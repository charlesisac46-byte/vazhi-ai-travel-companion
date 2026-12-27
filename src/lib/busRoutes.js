// Bundled offline subset of checked, directional Chennai MTC route pages.
const routes = [
  { number: '37C', source: 'https://moovitapp.com/index/en/public_transit-line-37c-Chennai-4612-975818-572878-0', stops: ['vadapalani', 'valluvar kottam', 'nungambakkam', 'sterling road', 'kelleys', 'esi', 'ayanavaram'] },
  { number: '37C', source: 'https://moovitapp.com/index/en/public_transit-line-37c-Chennai-4612-975818-572878-1', stops: ['ayanavaram', 'esi', 'egmore', 'nungambakkam', 'valluvar kottam', 'vadapalani'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-1', stops: ['thiruvanmiyur', 'adyar', 'saidapet', 't nagar', 'valluvar kottam', 'nungambakkam', 'sterling road', 'chetpet', 'kilpauk', 'icf'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-3', stops: ['icf', 'kilpauk', 'chetpet', 'nungambakkam', 'valluvar kottam', 't nagar', 'saidapet', 'adyar', 'thiruvanmiyur'] },
  { number: '47A', source: 'https://moovitapp.com/index/en/public_transit-line-47a-Chennai-4612-975818-572908-0', stops: ['villivakkam', 'icf', 'kilpauk', 'kelleys', 'esi', 'ayanavaram'] },
  { number: '48C', source: 'https://moovitapp.com/index/en/public_transit-line-48c-Chennai-4612-975818-572914-0', stops: ['cmbt', 'villivakkam', 'icf', 'ayanavaram'] },
  { number: '27B', source: 'https://moovitapp.com/index/en/public_transit-line-27b-Chennai-4612-975818-572852-6', stops: ['cmbt', 'arumbakkam', 'aminjikarai', 'chetpet', 'egmore', 'triplicane'] }
];
const aliases = { 'nungambakkam rs': 'nungambakkam', 'nungambakkam railway station': 'nungambakkam', 'ayanavarm': 'ayanavaram', 'ayanavaram depot': 'ayanavaram', 'ayanavaram bs': 'ayanavaram', 'thiyagaraya nagar': 't nagar', 'mgr koyambedu': 'cmbt', 'koyambedu bus stand': 'cmbt', 'icf colony': 'icf', 'integral coach factory': 'icf', 'kilpauk garden': 'kilpauk', 'chetpet railway station': 'chetpet', 'egmore bus stand': 'egmore', 'esi ayanavaram': 'esi' };
const stop = value => { const key = String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); return aliases[key] || key; };
export function starterBusResult(from, to, lang = 'en') {
  const a = stop(from), b = stop(to), ta = lang === 'ta';
  if (!a || !b || a === b) return null;
  const direct = routes.filter(r => r.stops.indexOf(a) >= 0 && r.stops.indexOf(b) > r.stops.indexOf(a));
  const found = new Map();
  for (const r of direct) found.set(r.number, { type: 'direct', busNumbers: [r.number], viaStops: [], sourceUrl: r.source, boardAt: a === 'nungambakkam' && r.number === '37C' ? 'Sterling Road / Loyola College' : null, limitedService: r.number === '37C' });
  if (!found.size) for (const first of routes.filter(r => r.stops.includes(a))) for (const second of routes.filter(r => r.stops.includes(b))) {
    for (const via of first.stops.slice(first.stops.indexOf(a) + 1)) {
      if (first.number === second.number || second.stops.indexOf(via) < 0 || second.stops.indexOf(b) <= second.stops.indexOf(via)) continue;
      const pair = `${first.number}-${second.number}`;
      if (!found.has(pair)) found.set(pair, { type: 'through', busNumbers: [first.number, second.number], viaStops: [via.replace(/\b\w/g, c => c.toUpperCase())], sourceUrl: first.source, secondSourceUrl: second.source });
    }
  }
  const busOptions = [...found.values()].slice(0, 5);
  if (!busOptions.length) return null;
  return { status: 'ok', busOptions, totalLow: busOptions[0].busNumbers.length * 6, totalHigh: busOptions[0].busNumbers.length * 81, sourceUrl: 'https://mtcbus.tn.gov.in/Home/fares', sourceDate: '2018-01-29', routeSourceUrl: busOptions[0].sourceUrl, fromStarter: true, steps: [], summary: ta ? 'சேமிக்கப்பட்ட MTC வழித்தடத் தகவல்; நேரடி சேவை அல்ல.' : 'Published bus routes from the starter map, not live arrivals.', note: ta ? '₹6–₹81 ஒரு பயணத்திற்கான வெளியிடப்பட்ட கட்டண வரம்பு (₹1 வரி உட்பட). உண்மையான கட்டணத்தை ஏறும் முன் உறுதிசெய்யவும்.' : 'Published fare range is ₹6–₹81 per boarding across ordinary to AC classes, including ₹1 cess. Actual stage and bus type determine your fare; check before travel.' };
}