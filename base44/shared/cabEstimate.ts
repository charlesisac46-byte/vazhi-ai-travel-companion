// Cab (Mini) fare estimate — the ONLY Pay Fair mode that calls AI.
// Reuses the OPENAI_API_KEY / gpt-5.4-mini setup used by chatReply, via the
// Responses API with the web_search tool. Only the road distance in km is sent,
// never raw coordinates.
import { secrets } from 'base44:runtime';
import { AI_MODEL } from './openai.ts';

const SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    low: { type: 'number' },
    high: { type: 'number' },
    note: { type: 'string' }
  },
  required: ['low', 'high', 'note']
};

// Cab (Mini) is now a calibrated local estimate matching ride-app "Economy" prices
// (base ~Rs 45 + ~Rs 11.9/km on road distance, +/- ~5%). Set to true to use the AI web-search lookup instead.
const USE_AI = false;
function localCab(roadKm: number) {
  const km = roadKm || 5;
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).split(/[^0-9]/).filter(Boolean)[0] || 0) % 24;
  let typical = Math.max(70, 45 + km * 11.9);
  if (hour >= 23 || hour < 5) typical *= 1.25;
  typical = Math.round(typical);
  return { low: Math.round(typical * 0.96), high: Math.round(typical * 1.06) };
}

export async function estimateCab(roadKm: number, language: string) {
  const ta = language === 'ta';
  const fallback = () => ({
    status: 'ok',
    estimateLabel: true,
    priceLabel: ta ? 'கார் (மினி) · வழக்கமான ஆப் கட்டணம்' : 'Cab (Mini) · typical app fare',
    totalLow: localCab(roadKm).low,
    totalHigh: localCab(roadKm).high,
    officialMeterFare: null,
    distanceKm: Math.round((roadKm || 5) * 10) / 10,
    steps: [],
    note: ta
      ? 'போக்குவரத்து, நாள் நேரம் மற்றும் சர்ஜ் விலையைப் பொறுத்து கட்டணங்கள் மாறும்.'
      : 'Fares change with traffic, time of day and surge pricing.',
    sourceUrl: null,
    fromAI: false
  });
  if (!USE_AI) return fallback();
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secrets.get('OPENAI_API_KEY') },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: AI_MODEL,
        tools: [{ type: 'web_search', user_location: { type: 'approximate', country: 'IN', region: 'Tamil Nadu', city: 'Chennai', timezone: 'Asia/Kolkata' } }],
        tool_choice: 'required',
        input: [{
          role: 'system',
          content: 'You estimate typical current Ola, Uber and Rapido Mini app fare ranges for road trips in Chennai. Return a short planning range in Indian Rupees for a single Mini cab (auto-trigger apps included) over the given road distance. Output JSON only with low (a reasonable lower bound), high (a reasonable upper bound) and note (one short sentence stating that fares change with traffic, time of day and surge pricing). Use current, realistic Chennai pricing.'
        }, {
          role: 'user',
          content: `Road distance: ${Math.round((roadKm || 5) * 10) / 10} km. Return JSON matching the schema.`
        }],
        text: { format: { type: 'json_schema', name: 'chennai_cab_fare', strict: true, schema: SCHEMA } }
      })
    });
    if (!response.ok) return fallback();
    const data = await response.json();
    const raw = (data.output || []).filter((item: any) => item.type === 'message')
      .flatMap((item: any) => item.content || [])
      .filter((part: any) => part.type === 'output_text')
      .map((part: any) => part.text).join('').replace(/【[^】]*】/g, '').trim();
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !Number.isFinite(parsed.low) || !Number.isFinite(parsed.high)) return fallback();
    const low = Math.max(0, Math.round(parsed.low));
    const high = Math.max(low, Math.round(parsed.high));
    return {
      status: 'ok',
      estimateLabel: true,
      priceLabel: ta ? 'கார் (மினி) · வழக்கமான ஆப் கட்டணம்' : 'Cab (Mini) · typical app fare',
      totalLow: low,
      totalHigh: high,
      officialMeterFare: null,
      distanceKm: Math.round((roadKm || 5) * 10) / 10,
      steps: [],
      note: ta
        ? 'போக்குவரத்து, நாள் நேரம் மற்றும் சர்ஜ் விலையைப் பொறுத்து கட்டணங்கள் மாறும்.'
        : 'Fares change with traffic, time of day and surge pricing.',
      sourceUrl: null,
      fromAI: true
    };
  } catch (error) {
    console.error('cab estimate failed:', error);
    return fallback();
  }
}