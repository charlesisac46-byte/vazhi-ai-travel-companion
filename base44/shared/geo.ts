import { coordinates, key } from './placeLookup.ts';
import { roadKm } from './roadDistances.ts';
const inside = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= 12.75 && lat <= 13.35 && lng >= 79.95 && lng <= 80.40;
const normalize = text => String(text || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
export const inChennai = inside;
export function haversine(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2));
}
export async function resolvePlace(text, base44, places = []) {
  const placeKey = normalize(text);
  const known = coordinates(text);
  if (known && inside(known[0],known[1])) return { lat:known[0], lng:known[1], label:text };
  const exact = places.find(p => [p.name,p.nameTamil,p.area,p.areaTamil].some(v => v && normalize(v) === placeKey));
  if (exact && inside(Number(exact.latitude),Number(exact.longitude))) return {lat:Number(exact.latitude),lng:Number(exact.longitude),label:exact.name};
  const cached = await base44.asServiceRole.entities.GeoCache.filter({placeKey});
  if (cached[0] && inside(cached[0].latitude,cached[0].longitude)) return {lat:cached[0].latitude,lng:cached[0].longitude,label:cached[0].label || text};
  const query = exact ? exact.name + ', Chennai' : text + ', Chennai';
  const params = new URLSearchParams({q:query,format:'jsonv2',limit:'3',viewbox:'79.95,13.35,80.40,12.75',bounded:'1',countrycodes:'in'});
  for (let attempt=0; attempt<2; attempt++) {
    try {
      const response = await fetch('https://nominatim.openstreetmap.org/search?' + params, {headers:{'User-Agent':'VazhiChennaiTravel/1.0 (https://vazhi-chennai-go.base44.app)','Accept':'application/json'},signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw new Error('Map service unavailable');
      const matches = await response.json();
      const match = matches.find(item => inside(Number(item.lat),Number(item.lon)));
      if (!match) return null;
      const result = {lat:Number(match.lat),lng:Number(match.lon),label:match.name || text};
      // Only named public places are cached. The caller never passes GPS here.
      await base44.asServiceRole.entities.GeoCache.create({placeKey,label:result.label,latitude:result.lat,longitude:result.lng});
      return result;
    } catch (error) { if (attempt === 1) throw error; }
  }
}
export async function routeDistance(a, b, fromName, toName) {
  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=false`;
  try {
    const response = await fetch(url,{signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error('Routing unavailable');
    const data = await response.json();
    const route = data.routes?.[0];
    if (!(route?.distance > 0) || !(route?.duration > 0)) throw new Error('Route not found');
    return {km:Math.round(route.distance/100)/10, minutes:Math.max(1,Math.round(route.duration/60)), approximate:false};
  } catch {
    const offline = fromName && toName ? roadKm(fromName,toName) : null;
    const km = offline > 0 ? offline : Math.max(0.1,haversine(a,b)*1.35);
    return {km:Math.round(km*10)/10,minutes:Math.max(1,Math.round(km/18*60)),approximate:true};
  }
}