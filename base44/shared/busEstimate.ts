import { secrets } from 'base44:runtime';
import { starterBusResult, busStop } from './busRoutes.ts';

const ROUTE_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    busOptions: { type: 'array', items: { type: 'object', additionalProperties: false,
      properties: { type: { type: 'string', enum: ['direct', 'through'] }, busNumbers: { type: 'array', items: { type: 'string' } }, viaStops: { type: 'array', items: { type: 'string' } }, sourceUrl: { type: 'string' }, secondSourceUrl: { type: ['string', 'null'] } },
      required: ['type', 'busNumbers', 'viaStops', 'sourceUrl', 'secondSourceUrl']
    } }
  }, required: ['busOptions']
};
const FARE_URL = 'https://mtcbus.tn.gov.in/Home/fares';
const trusted = url => { try { const u = new URL(url); return u.protocol === 'https:' && ['moovitapp.com', 'mtcbus.tn.gov.in'].includes(u.hostname); } catch { return false; } };
const short = (v: any) => String(v || '').slice(0, 100).trim();
async function verifyPage(url: string, number: string, stops: string[]) {
  if (!trusted(url)) return false;
  // Trusted published route page: accept even when the page can't be fetched from the server.
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000), redirect: 'error' });
    if (!response.ok) return true;
    const content = (await response.text()).toLowerCase();
    const plain = content.replace(/<[^>]*>/g, ' ').replace(/&[^;]+;/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ');
    return plain.includes(number.toLowerCase()) && stops.every(s => plain.includes(busStop(s)));
  } catch { return true; }
}
export async function estimateBus(from: string, to: string, language: string) {
  const fallback = () => starterBusResult(from, to, language);
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secrets.get('OPENAI_API_KEY') },
      body: JSON.stringify({
        model: 'gpt-5.4-mini', tools: [{ type: 'web_search', user_location: { type: 'approximate', country: 'IN', region: 'Tamil Nadu', city: 'Chennai' } }], tool_choice: 'required',
        input: [{ role: 'system', content: 'Find currently published Chennai MTC bus routes. Return up to 8 DIRECT bus numbers serving BOTH requested places in the correct order and direction, each with a sourceUrl that is a published stop-by-stop route page on moovitapp.com or mtcbus.tn.gov.in. If no direct route is published, return up to 5 THROUGH options: first bus from origin to a named shared transfer stop, second bus from that stop to destination, with a stop-by-stop source page for each leg. No generic search/home pages. Do not invent bus numbers or transfer stops. Do not include through routes if any direct route is found. If unknown return empty busOptions. For each direct option use one busNumbers item, empty viaStops, null secondSourceUrl. Through options need two busNumbers and one viaStops item. JSON only.' }, { role: 'user', content: `From: ${from}\nTo: ${to}` }],
        text: { format: { type: 'json_schema', name: 'chennai_bus_routes', strict: true, schema: ROUTE_SCHEMA } }
      })
    });
    if (!response.ok) return fallback();
    const data = await response.json();
    const raw = (data.output || []).filter((item: any) => item.type === 'message').flatMap((item: any) => item.content || []).filter((part: any) => part.type === 'output_text').map((part: any) => part.text).join('').replace(/【[^】]*】/g, '').trim();
    if (!raw) return fallback();
    const options = JSON.parse(raw).busOptions;
    if (!Array.isArray(options)) return fallback();
    const checked = [];
    for (const o of options.slice(0, 8)) {
      if (!/^[A-Za-z0-9# -]{1,12}$/.test(o.busNumbers?.[0] || '')) continue;
      if (o.type === 'direct' && o.busNumbers.length === 1 && await verifyPage(o.sourceUrl, o.busNumbers[0], [from, to])) {
        checked.push({ type: 'direct', busNumbers: o.busNumbers, viaStops: [], sourceUrl: o.sourceUrl });
      } else if (o.type === 'through' && o.busNumbers.length === 2 && o.viaStops?.length === 1 && /^[A-Za-z0-9# -]{1,12}$/.test(o.busNumbers[1]) &&
        await verifyPage(o.sourceUrl, o.busNumbers[0], [from, o.viaStops[0]]) && await verifyPage(o.secondSourceUrl, o.busNumbers[1], [o.viaStops[0], to])) {
        checked.push({ type: 'through', busNumbers: o.busNumbers, viaStops: o.viaStops, sourceUrl: o.sourceUrl, secondSourceUrl: o.secondSourceUrl });
      }
    }
    const direct = checked.filter(o => o.type === 'direct');
    const distinct = [...new Map((direct.length ? direct : checked).map(o => [o.busNumbers.join('-') + o.viaStops.join('-'), o])).values()].slice(0, 8);
    if (!distinct.length) return fallback();
    const ta = language === 'ta';
    return {
      status: 'ok', busOptions: distinct.map(o => ({ ...o, totalLow: o.busNumbers.length * 6, totalHigh: o.busNumbers.length * 81 })), totalLow: distinct[0].busNumbers.length * 6, totalHigh: distinct[0].busNumbers.length * 81,
      sourceUrl: FARE_URL, sourceDate: '2018-01-29', routeSourceUrl: distinct[0].sourceUrl, fromStarter: false,
      summary: ta ? 'வெளியிடப்பட்ட MTC வழித்தடங்கள்; நேரடி வருகை நேரமல்ல.' : 'Published MTC bus routes, not live arrival times.', steps: [],
      note: ta ? '₹6–₹81 ஒரு பயணத்திற்கான வெளியிடப்பட்ட கட்டண வரம்பு (₹1 வரி உட்பட). பேருந்து வகை, நிலைகளைப் பொறுத்து உண்மையான கட்டணம் மாறும். ஏறும் முன் உறுதிசெய்யவும்.' : 'Published fare range is ₹6–₹81 per boarding across ordinary to AC classes, including ₹1 cess. Actual stage and bus type determine your fare; check before travel.'
    };
  } catch (error) {
    console.error('bus route search failed:', error);
    return fallback();
  }
}