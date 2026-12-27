import { forwardSearch } from '@/lib/geolocation';
import { localPlace } from '@/components/payfair/localPlaces';

const resolvedPlaces = new Map();
export default async function resolveRoadPlace(text) {
  const key = text.trim().toLowerCase();
  if (!key) return null;
  if (resolvedPlaces.has(key)) return resolvedPlaces.get(key);
  const request = (async () => {
    const local = await localPlace(text);
    if (Number.isFinite(local?.lat) && Number.isFinite(local?.lng)) return local;
    const query = local?.en || text;
    const valid = list => list.find(place => Number.isFinite(place.lat) && Number.isFinite(place.lng));
    return valid(await forwardSearch(query)) || (/chennai/i.test(query) ? null : valid(await forwardSearch(`${query}, Chennai`))) || null;
  })();
  resolvedPlaces.set(key, request);
  try {
    const result = await request;
    if (!result) resolvedPlaces.delete(key);
    return result;
  } catch {
    resolvedPlaces.delete(key);
    return null;
  }
}