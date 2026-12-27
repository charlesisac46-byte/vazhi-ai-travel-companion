import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const audioUrl = String(body.audio_url || '');
    const language = body.language === 'ta' ? 'ta' : 'en';
    if (!audioUrl) return Response.json({ error: 'audio_url required' }, { status: 400 });

    const result = await base44.asServiceRole.integrations.Core.TranscribeAudio({ audio_url: audioUrl });
    let text = typeof result === 'string' ? result : (result.text || '');

    // Raw speech-to-text on colloquial Chennai Tamil often garbles words or renders them in
    // English letters. Run a correction pass so the transcript matches what was actually said.
    if (text && language === 'ta') {
      try {
        const corrected = await base44.asServiceRole.integrations.Core.InvokeLLM({
          prompt: `This is a raw speech-to-text transcript of someone speaking everyday, colloquial Tamil (Chennai dialect). The transcript may have misheard words, garbled sounds, or Tamil words typed out in English letters. Rewrite it as accurate, natural Tamil script text with the same meaning and intent as what was actually said. Only fix transcription errors, do not add new information. Return ONLY the corrected Tamil text, nothing else.\n\nRaw transcript: "${text}"`,
          model: 'gemini_3_8_flash'
        });
        const fixed = typeof corrected === 'string' ? corrected.trim() : '';
        if (fixed) text = fixed;
      } catch {
        // keep the raw transcript if the correction pass fails
      }
    }

    return Response.json({ text });
  } catch (error) {
    console.error('transcribeVoice error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}