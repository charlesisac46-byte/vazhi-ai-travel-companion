import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { BUS_STOPS } from '../../shared/busGtfsStops.ts';

// Returns the closest named bus stops. Coordinates are used in memory only, never stored.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    // Public, deterministic stop lookup; no personal data or stored coordinates.
    const { lat, lng } = await req.json();
    const a = { lat: Number(lat), lng: Number(lng) };
    if (!Number.isFinite(a.lat) || !Number.isFinite(a.lng)) return Response.json({ error: 'Location is required' }, { status: 400 });
    const r = (d) => (d * Math.PI) / 180;
    const best = new Map();
    for (const [name, dLat, dLng] of BUS_STOPS) {
      const b = { lat: 12.9 + dLat / 1e4, lng: 80.1 + dLng / 1e4 };
      const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
      const d = 12742 * Math.asin(Math.sqrt(h));
      if (!best.has(name) || best.get(name).d > d) best.set(name, { name, ...b, d });
    }
    const stops = [...best.values()].sort((x, y) => x.d - y.d).slice(0, 3)
      .map((s) => ({ name: s.name, lat: s.lat, lng: s.lng, distanceM: Math.round(s.d * 1000) }));
    return Response.json({ stops });
  } catch (error) {
    console.error('nearestBusStop error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}