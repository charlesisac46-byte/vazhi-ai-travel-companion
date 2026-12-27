// Browser geolocation + free OpenStreetMap Nominatim lookups (forward & reverse).
// Coordinates are only ever returned to the caller in memory — nothing here writes
// to storage or the database. A descriptive origin Referer is sent (Nominatim's
// usage policy) and forward requests are throttled to at most ~1 per second since
// it is a shared free service. No paid map service is used anywhere in this feature.

const NOMINATIM = 'https://nominatim.openstreetmap.org';
// Chennai bounding box: left(lng), top(lat), right(lng), bottom(lat)
const VIEWBOX = '79.95,13.35,80.40,12.75';
const HEADERS = { Accept: 'application/json' };
// Browsers can't set the Referer header manually, but sending the full page
// URL as Referer is what Nominatim asks for. no-referrer-when-downgrade keeps
// the https app origin (vazhi-chennai-go.base44.app) visible on https requests.
const REFERRER = 'no-referrer-when-downgrade';

export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('unsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

// Throttle so we never fire more than ~1 Nominatim request per second.
let lastCall = 0;
function throttleNow() {
  const now = Date.now();
  const wait = Math.max(0, 1000 - (now - lastCall));
  lastCall = now + wait;
  return wait;
}

export async function forwardSearch(query) {
  const q = String(query || '').trim();
  if (q.length < 3) return [];
  const wait = throttleNow();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    limit: '5',
    viewbox: VIEWBOX,
    bounded: '1',
    countrycodes: 'in',
    'accept-language': 'en'
  });
  const res = await fetch(`${NOMINATIM}/search?${params}`, { headers: HEADERS, referrerPolicy: REFERRER, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('search failed');
  const data = await res.json();
  return data.map((d) => {
    const parts = (d.display_name || d.name || q).split(',').map((s) => s.trim()).filter(Boolean);
    return { lat: Number(d.lat), lng: Number(d.lon), name: parts.slice(0, 3).join(', ') || q };
  });
}

export async function reverseGeocode(lat, lng) {
  const params = new URLSearchParams({ format: 'jsonv2', lat: String(lat), lon: String(lng), zoom: '14', addressdetails: '1' });
  const res = await fetch(`${NOMINATIM}/reverse?${params}`, { headers: HEADERS, referrerPolicy: REFERRER, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('reverse geocode failed');
  const data = await res.json();
  const a = data.address || {};
  const short = a.suburb || a.neighbourhood || a.residential || a.road || a.village || a.town;
  const city = a.city_district || a.city || a.town;
  if (short) return city && city !== short ? `${short}, ${city}` : short;
  if (data.display_name) return data.display_name.split(',').slice(0, 2).join(',').trim();
  return null;
}