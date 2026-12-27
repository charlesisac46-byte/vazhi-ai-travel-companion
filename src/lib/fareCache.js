// Caches a fare estimate result (never coordinates) for 12 hours so repeat lookups
// for the same From + To + mode + language don't cost another AI + web-search call.
const PREFIX = 'vazhi-fare-v5-';
const TTL_MS = 12 * 60 * 60 * 1000;

function cacheKey(mode, from, to, lang) {
  return PREFIX + mode + '|' + String(from).trim().toLowerCase() + '|' + String(to).trim().toLowerCase() + '|' + lang;
}

export function getCachedFare(mode, from, to, lang) {
  try {
    const raw = localStorage.getItem(cacheKey(mode, from, to, lang));
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (!data || Date.now() - ts > TTL_MS) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearBusFareCache() {
  try { for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX + 'bus|')) localStorage.removeItem(key); } catch { /* Storage unavailable. */ }
}

export function setCachedFare(mode, from, to, lang, data) {
  try {
    localStorage.setItem(cacheKey(mode, from, to, lang), JSON.stringify({ data, ts: Date.now() }));
  } catch {
    // localStorage unavailable or full — safe to ignore, it's only a cost-saving cache.
  }
}