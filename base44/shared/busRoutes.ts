// Small, directional starter map. Stop sequences were checked against the linked
// published route pages; this is not a live timetable or a complete MTC network.
export const STARTER_ROUTES = [
  { number: '37C', source: 'https://moovitapp.com/index/en/public_transit-line-37c-Chennai-4612-975818-572878-0', stops: ['Vadapalani', 'Valluvar Kottam', 'Nungambakkam', 'Sterling Road', 'Kelleys', 'Esi', 'Ayanavaram'] },
  { number: '37C', source: 'https://moovitapp.com/index/en/public_transit-line-37c-Chennai-4612-975818-572878-1', stops: ['Ayanavaram', 'Esi', 'Egmore', 'Nungambakkam', 'Valluvar Kottam', 'Vadapalani'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-1', stops: ['Thiruvanmiyur', 'Adyar', 'Saidapet', 'T Nagar', 'Valluvar Kottam', 'Nungambakkam', 'Sterling Road', 'Chetpet', 'Kilpauk', 'ICF'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-3', stops: ['ICF', 'Kilpauk', 'Chetpet', 'Nungambakkam', 'Valluvar Kottam', 'T Nagar', 'Saidapet', 'Adyar', 'Thiruvanmiyur'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-0', stops: ['Villivakkam', 'ICF', 'Kilpauk', 'Kelleys', 'Esi', 'Ayanavaram'] },
  { number: '48C', source: 'https://moovitapp.com/index/en/public_transit-line-48c-Chennai-4612-975818-572914-0', stops: ['CMBT', 'Villivakkam', 'ICF', 'Ayanavaram'] },
  { number: '27B', source: 'https://moovitapp.com/index/en/public_transit-line-27b-Chennai-4612-975818-572852-6', stops: ['CMBT', 'Arumbakkam', 'Aminjikarai', 'Chetpet', 'Egmore', 'Triplicane'] }
];

const ALIASES: Record<string, string> = { 'nungambakkam rs': 'nungambakkam', 'nungambakkam railway station': 'nungambakkam', 'ayanavarm': 'ayanavaram', 'ayanavaram depot': 'ayanavaram', 'ayanavaram bs': 'ayanavaram', 't nagar': 't nagar', 'thiyagaraya nagar': 't nagar', 'mgr koyambedu': 'cmbt', 'koyambedu bus stand': 'cmbt', 'icf colony': 'icf', 'integral coach factory': 'icf', 'kilpauk garden': 'kilpauk', 'chetpet railway station': 'chetpet', 'egmore bus stand': 'egmore', 'esi ayanavaram': 'esi' };
export function busStop(value: string) {
  const clean = String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  return ALIASES[clean] || clean;
}
export function starterBusOptions(from: string, to: string) {
  const start = busStop(from), end = busStop(to);
  if (!start || !end || start === end) return [];
  const routes = STARTER_ROUTES.map(r => ({ ...r, stops: r.stops.map(busStop) }));
  const direct = routes.filter(r => r.stops.indexOf(start) !== -1 && r.stops.indexOf(end) > r.stops.indexOf(start));
  const unique = new Map<string, any>();
  for (const r of direct) unique.set(r.number, { type: 'direct', busNumbers: [r.number], viaStops: [], sourceUrl: r.source, boardAt: start === 'nungambakkam' && r.number === '37C' ? 'Sterling Road / Loyola College' : null, limitedService: r.number === '37C' });
  if (unique.size) return [...unique.values()].slice(0, 8);
  for (const first of routes.filter(r => r.stops.includes(start))) {
    for (const second of routes.filter(r => r.stops.includes(end))) {
      for (const via of first.stops.slice(first.stops.indexOf(start) + 1)) {
        if (second.stops.indexOf(via) < 0 || second.stops.indexOf(end) <= second.stops.indexOf(via) || first.number === second.number) continue;
        const pair = `${first.number}-${second.number}`;
        if (!unique.has(pair)) unique.set(pair, { type: 'through', busNumbers: [first.number, second.number], viaStops: [via.replace(/\b\w/g, c => c.toUpperCase())], sourceUrl: first.source, secondSourceUrl: second.source });
      }
    }
  }
  return [...unique.values()].slice(0, 5);
}

export function starterBusResult(from: string, to: string, language = 'en') {
  const ta = language === 'ta';
  const options = starterBusOptions(from, to);
  if (!options.length) return { status: 'unavailable', summary: ta ? 'இந்த வழிக்கு உறுதிப்படுத்தப்பட்ட பேருந்து தகவல் இல்லை.' : 'No confirmed bus option is available in the starter map for this route.', note: ta ? 'MTC பயணத் திட்டத்தில் சரிபார்க்கவும்.' : 'Check the MTC journey planner for other routes.', busOptions: [], alternativeMode: null };
  return {
    status: 'ok', busOptions: options, totalLow: options[0].busNumbers.length * 5, totalHigh: options[0].busNumbers.length * 49,
    sourceUrl: 'https://mtcbus.tn.gov.in/Home/fares', sourceDate: '2018-01-29', routeSourceUrl: options[0].sourceUrl,
    summary: ta ? 'சேமிக்கப்பட்ட MTC வழித்தடத் தகவல்; நேரடி சேவை அல்ல.' : 'Published bus routes from the starter map, not live arrivals.',
    note: ta ? '₹5–₹49 ஒரு பயணத்திற்கான வெளியிடப்பட்ட கட்டண வரம்பு. பேருந்து வகை மற்றும் நிலைகளைப் பொறுத்து உண்மையான கட்டணம் மாறும். ஏறும் முன் MTC-யில் உறுதிசெய்யவும்.' : 'Published fare range is ₹5–₹49 per boarding across ordinary to deluxe classes; actual stage and bus type determine your fare. Check service before travel.',
    steps: [], fromStarter: true
  };
}