// Resolves a typed place ("T. Nagar", "Adyar, Chennai") to the set of bundled stop keys it covers.
const ALIASES: [RegExp, string][] = [
  [/\bt\s?nagar\b/g, 'thiyagaraya nagar'], [/\bthiyagarayanagar\b/g, 'thiyagaraya nagar'], [/\bthyagaraya\b/g, 'thiyagaraya'],
  [/\bannanagar\b/g, 'anna nagar'], [/\bkk\s?nagar\b/g, 'kk nagar'], [/\bcmbt\b/g, 'koyambedu'], [/\bcentral\b/g, 'central'],
  [/\bparrys\b/g, 'parry'], [/\bmylapur\b/g, 'mylapore'], [/\bvadapalani\b/g, 'vadapalani'], [/\bbroadway\b/g, 'broadway'],
  [/\bchennai\b/g, ''], [/\btamil nadu\b/g, ''], [/\bindia\b/g, '']
];
const NOISE = new Set(['bus', 'stop', 'stand', 'depot', 'terminus', 'signal', 'station', 'railway', 'rs', 'bs', 'or', 'towards', 'the', 'old', 'new', 'junction', 'jn', 'main', 'road']);

export function stopKey(value: string) {
  let s = String(value || '').toLowerCase().replace(/\(([^)]*)\)/g, ' $1 ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [re, rep] of ALIASES) s = s.replace(re, rep);
  return s.replace(/\s+/g, ' ').trim();
}
const tokens = (s: string) => stopKey(s).split(' ').filter(t => t && !NOISE.has(t));

// Allow one typo on longer words (e.g. "gundy" vs "guindy").
function near(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

// Returns every stop key whose words include all the query's meaningful words.
export function matchStops(query: string, stopKeys: string[]) {
  const q = tokens(String(query || '').split(',')[0]);
  if (!q.length) return new Set<string>();
  const out = new Set<string>();
  for (const key of stopKeys) {
    const words = key.split(' ');
    if (q.every(t => words.some(w => near(t, w)))) out.add(key);
  }
  return out;
}