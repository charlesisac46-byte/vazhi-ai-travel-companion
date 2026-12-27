// Chennai knowledge that the AI (GPT) and the fallback planner both use:
// clean place catalog, travel zones, fare rules, and time of day.

const CITY = ['t nagar', 't. nagar', 'nungambakkam', 'pondy bazaar', 'choolaimedu', 'teynampet', 'mylapore', 'royapettah',
  'egmore', 'purasaiwalkam', 'periamet', 'chepauk', 'park town', 'triplicane', 'santhome', 'marina', 'chetpet',
  'cathedral road', 'raja annamalai puram', 'guindy', 'koyambedu', 'perambur', 'parrys', 'george town', 'sowcarpet'];
const SOUTH = ['thiruvanmiyur', 'besant nagar', 'palavakkam', 'injambakkam', 'pallikaranai', 'siruseri', 'madambakkam',
  'nanmangalam', 'st. thomas mount'];
const ECR = ['muttukadu', 'covelong', 'kelambakkam', 'vadanemmeli', 'kadappakkam', 'kalpakkam', 'thiruvidanthai'];
const FAR = ['pulicat', 'mangadu', 'thiruneermalai'];

// city = central Chennai, south = Adyar/OMR side, ecr = East Coast Road day trip, far = separate day trip
export function zoneOf(area) {
  const a = String(area || '').toLowerCase().trim();
  if (FAR.includes(a)) return 'far';
  if (ECR.includes(a)) return 'ecr';
  if (SOUTH.includes(a)) return 'south';
  return 'city';
}

const DEFAULT_COST = { beach: 0, temple: 0, church: 0, heritage: 0, park: 50, nature: 50, museum: 50, market: 250, food: 250, mall: 400, hotel: 1500 };

const ALIASES = {
  'government museum': 'egmore government museum',
  'chetpet ecotourism wetland': 'chetpet ecopark'
};

export function placeKey(p) {
  const n = String(p.name || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  return ALIASES[n] || n;
}

function richness(p) {
  return (p.typicalCost !== undefined && p.typicalCost !== null ? 2 : 0) + (p.crowdByTime ? 2 : 0) + (p.imageUrl ? 1 : 0) + (p.description ? 1 : 0);
}

// Remove duplicate records of the same real place and fill missing costs with sensible defaults.
export function cleanPlaces(places) {
  const best = new Map();
  for (const p of places || []) {
    const k = placeKey(p);
    const cur = best.get(k);
    if (!cur || richness(p) > richness(cur)) best.set(k, p);
  }
  return Array.from(best.values()).map((p) => ({
    ...p,
    typicalCost: (p.typicalCost !== undefined && p.typicalCost !== null) ? Number(p.typicalCost) : (DEFAULT_COST[p.category] ?? 0)
  }));
}

const L = { low: 'l', medium: 'm', high: 'h' };

// Compact catalog that is handed to GPT. costPP = typical spend per person in rupees.
export function catalogForAI(places, language) {
  return places.map((p) => ({
    id: p.id,
    name: (language === 'ta' && p.nameTamil) ? p.nameTamil : p.name,
    area: p.area || '',
    zone: zoneOf(p.area),
    cat: p.category,
    costPP: p.typicalCost,
    tier: p.budgetTier || '',
    hidden: !!p.lesserKnown,
    tags: Array.isArray(p.interests) ? p.interests : [],
    crowd: p.crowdByTime
      ? (L[p.crowdByTime.morning] || 'm') + (L[p.crowdByTime.afternoon] || 'm') + (L[p.crowdByTime.evening] || 'm')
      : (L[p.crowdLevel] || 'm').repeat(3),
    tip: p.tips ? String(p.tips).slice(0, 90) : undefined
  }));
}

export const FARE_FACTS = `Only give a rough general idea of Chennai auto rickshaw and cab fares in casual conversation (for example, a short local ride costs a small amount and a longer cross-town ride costs more) and always tell the user to open the Pay Fair tab in the app for an exact, up-to-date estimate for their specific route. Chennai Metro tickets are roughly 10 to 50 rupees and suburban train tickets are roughly 5 to 20 rupees, but mention these can change and Pay Fair has the latest station-to-station fare. An auto carries up to 3 people, a cab up to 4. Fares may be revised by the government at any time.`;

export const CROWD_KEY_HELP = 'crowd is three letters for morning, afternoon, evening (l = low, m = medium, h = high).';

// Current Chennai time (IST) and time of day.
export function chennaiNow() {
  const now = new Date();
  const ist = new Date(now.getTime() + (5.5 * 60 + now.getTimezoneOffset()) * 60000);
  const h = ist.getHours();
  const tod = h < 12 ? 'morning' : (h < 17 ? 'afternoon' : 'evening');
  const hh = ((h + 11) % 12) + 1;
  const mm = String(ist.getMinutes()).padStart(2, '0');
  return { text: hh + ':' + mm + ' ' + (h < 12 ? 'AM' : 'PM'), tod };
}

export function roundTo10(n) {
  return Math.max(0, Math.round(Number(n) / 10) * 10);
}