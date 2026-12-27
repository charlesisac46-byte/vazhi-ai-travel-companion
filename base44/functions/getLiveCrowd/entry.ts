import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { chennaiNow } from '../../shared/chennai.ts';
import { stripFormatting } from '../../shared/textFormat.ts';
import { publicViewer } from '../../shared/publicViewer.ts';

const MAX_PLACES = 20;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['results'],
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'level', 'reason'],
        properties: {
          id: { type: 'string' },
          level: { type: 'string', enum: ['low', 'medium', 'high'] },
          reason: { type: 'string' }
        }
      }
    }
  }
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await publicViewer(base44);
    const body = await req.json().catch(() => ({}));
    if (!user || body.guest) return Response.json({ results: [] });
    const language = body.language === 'ta' ? 'ta' : 'en';
    const places = Array.isArray(body.places) ? body.places.slice(0, MAX_PLACES) : [];
    if (!places.length) return Response.json({ results: [] });

    const list = places
      .filter((p) => p && p.id && p.name)
      .map((p) => ({ id: String(p.id), name: String(p.name).slice(0, 80), area: String(p.area || '').slice(0, 60), category: String(p.category || '').slice(0, 30) }));
    if (!list.length) return Response.json({ results: [] });

    const now = chennaiNow();
    const day = new Date().toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' });
    const langName = language === 'ta' ? 'Tamil (தமிழ்)' : 'English';

    const prompt = `You estimate how busy real places in Chennai, India are RIGHT NOW.
Current Chennai time: ${now.text} (${now.tod}), ${day}.
For each place below, use live web search (news, events, traffic, holidays) plus normal patterns for this day and time to judge current crowd level.
Places (id, name, area, category): ${JSON.stringify(list)}
For every id, return level low, medium or high, and a one short plain sentence reason in ${langName} with no markdown or symbols, mentioning something concrete (time of day, day, or an event) that justifies it.
Return every id exactly once.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: 'gemini_3_8_flash',
      response_json_schema: SCHEMA
    });

    const validIds = new Set(list.map((p) => p.id));
    const results = (Array.isArray(result.results) ? result.results : [])
      .filter((r) => r && validIds.has(String(r.id)) && ['low', 'medium', 'high'].includes(r.level))
      .map((r) => ({ id: String(r.id), level: r.level, reason: stripFormatting(r.reason).slice(0, 160) }));

    return Response.json({ results });
  } catch (error) {
    console.error('getLiveCrowd error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}