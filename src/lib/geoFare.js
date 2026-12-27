// Pay Fair road routing and calibrated planning fares. Session memory only.
export function haversineKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2));
}

// Measurements from OSRM on 2026-09-29; targets are the previous daytime
// formula evaluated at these exact endpoints. Unconstrained least-squares fit.
export const CALIBRATION = {
  date: '2026-09-29',
  old: { roadFactor: 1.5, auto: { base: 30, perKm: 12.9 }, cab: { base: 45, perKm: 11.9 } },
  auto: { base: -9.135306074780564, perKm: 17.26222378480771, minimum: 45 },
  cab: { base: 8.024614889387484, perKm: 15.994569636723911, minimum: 70 },
  routes: [
    { from: 'T Nagar', to: 'Marina Beach', a: { lat: 13.0378289, lng: 80.231836 }, b: { lat: 13.0532752, lng: 80.2833106 }, oldKm: 8.751783228471872, km: 8.2541, auto: 143, cab: 149 },
    { from: 'Egmore', to: 'Guindy', a: { lat: 13.0728321, lng: 80.2576906 }, b: { lat: 13.0086685, lng: 80.2126063 }, oldKm: 12.969190517071414, km: 12.9687, auto: 197, cab: 199 },
    { from: 'Central', to: 'Airport', a: { lat: 13.0825901, lng: 80.2763077 }, b: { lat: 12.993374, lng: 80.1725867 }, oldKm: 22.482993084399354, km: 18.5986, auto: 320, cab: 313 }
  ]
};
export const CITY_ROAD_FACTOR = 1.3;
export const roadKm = (a, b) => haversineKm(a, b) * CITY_ROAD_FACTOR;
const roadRoutes = new Map();
export async function roadDistance(a, b) {
  const key = `${a.lng},${a.lat};${b.lng},${b.lat}`;
  if (roadRoutes.has(key)) return roadRoutes.get(key);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${key}?overview=false`, { signal: controller.signal });
    if (!response.ok) throw new Error('Road route unavailable');
    const data = await response.json();
    const route = data.routes?.[0];
    if (data.code !== 'Ok' || !route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration) || route.distance <= 0 || route.duration < 0) throw new Error('No road route');
    const result = { km: route.distance / 1000, minutes: route.duration / 60, approximate: false };
    roadRoutes.set(key, result);
    return result;
  } catch {
    const km = roadKm(a, b);
    return { km, minutes: km / 18 * 60, approximate: true };
  } finally {
    clearTimeout(timeout);
  }
}

// Current hour in Chennai (IST, UTC+5:30).
export function chennaiHour() {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
}

// Night is a warning, not an invented multiplier. Peak affects only the high end.
function planningFare(mode, distanceKm, hour) {
  const h = Number.isFinite(hour) ? hour : chennaiHour();
  const night = h >= 23 || h < 5;
  const peak = (h >= 8 && h < 11) || (h >= 17 && h < 21);
  const rates = CALIBRATION[mode];
  const typical = Math.round(Math.max(rates.minimum, rates.base + distanceKm * rates.perKm));
  return { typical, night, peak, low: Math.round(typical * 0.9), high: Math.round(typical * 1.18 * (peak ? 1.1 : 1)) };
}
export function autoFare(distanceKm, hour) {
  return { meter: null, ...planningFare('auto', distanceKm, hour) };
}
export function cabFare(distanceKm, hour) {
  return planningFare('cab', distanceKm, hour);
}