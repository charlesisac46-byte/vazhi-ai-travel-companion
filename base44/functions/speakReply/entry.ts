import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { stripFormatting } from '../../shared/textFormat.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    let text = stripFormatting(String(body.text || '').slice(0, 5000));
    const language = body.language === 'ta' ? 'ta' : 'en';
    if (!text) return Response.json({ error: 'text required' }, { status: 400 });

    // Fix the TTS engine mispronouncing the app name "Vazhi" as "very" in English speech.
    if (language === 'en') {
      text = text.replace(/\bVazhi\b/gi, 'Vaa-zhi');
    }

    const result = await base44.asServiceRole.integrations.Core.GenerateSpeech({
      text,
      language_code: language === 'ta' ? 'ta' : undefined,
      // "honey" (warm, soft) reads Tamil more naturally than the default voice.
      voice: language === 'ta' ? 'honey' : undefined
    });
    const url = typeof result === 'string' ? result : (result.url || '');
    return Response.json({ url });
  } catch (error) {
    console.error('speakReply error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}