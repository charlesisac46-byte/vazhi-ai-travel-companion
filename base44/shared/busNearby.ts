import { BUS_STOPS } from './busGtfsStops.ts';

const STOPS = BUS_STOPS.map(([name, la, ln]) => ({ name, lat: 12.9 + la / 1e4, lng: 80.1 + ln / 1e4 }));

function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Unique stop names within radiusM of coords, nearest first (max 15).
export function nearbyStops(coords: { lat: number; lng: number } | null | undefined, radiusM: number) {
  if (!coords) return [];
  const best = new Map<string, number>();
  for (const s of STOPS) {
    const d = haversineM(coords, s);
    if (d <= radiusM && (!best.has(s.name) || d < best.get(s.name)!)) best.set(s.name, d);
  }
  return [...best.entries()].sort((a, b) => a[1] - b[1]).slice(0, 15).map(([name, distanceM]) => ({ name, distanceM: Math.round(distanceM) }));
}