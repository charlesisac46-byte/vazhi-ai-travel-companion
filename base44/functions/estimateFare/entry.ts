import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { directoryBusResult } from '../../shared/busDirectory.ts';
import { estimateBus } from '../../shared/busEstimate.ts';
import { computeMetro, computeSuburban } from '../../shared/railFareCalc.ts';
import { estimateCab } from '../../shared/cabEstimate.ts';
import { inChennai } from '../../shared/geo.ts';
import { publicViewer } from '../../shared/publicViewer.ts';

function coordsOf(v) {
  if (v && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng))) return { lat: Number(v.lat), lng: Number(v.lng) };
  return null;
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await publicViewer(base44);
    const body = await req.json();
    const mode = ['auto','cab','metro','train','bus'].includes(body.mode) ? body.mode : null;
    const from = String(body.from || '').trim().slice(0,100);
    const to = String(body.to || '').trim().slice(0,100);
    const language = body.language === 'ta' ? 'ta' : 'en';
    if (!mode || !from || !to) return Response.json({error:'Mode, origin and destination are required'},{status:400});

    // Bus: curated and bundled central Chennai routes first; AI only on a directory miss.
    if (mode === 'bus') {
      const routes = await base44.entities.BusRoute.list('-updated_date',500);
      const dir = directoryBusResult(from,to,language,routes,coordsOf(body.fromCoords),coordsOf(body.toCoords));
      if (dir.result) return Response.json(dir.result);
      const ta = language === 'ta';
      if (dir.outside.length) return Response.json({ status:'unavailable', busOptions:[], alternativeMode:null,
        summary: ta ? 'பேருந்து தகவல் மத்திய சென்னையை மட்டுமே உள்ளடக்கியது (சுமார் கிண்டி முதல் பேசின் பிரிட்ஜ் வரை, வடபழனி முதல் மெரினா வரை). இந்த இடம் அந்தப் பகுதிக்கு வெளியே உள்ளது.' : 'Bus data covers central Chennai (roughly Guindy to Basin Bridge and Vadapalani to Marina). This place is outside that area.',
        note: ta ? 'ஆட்டோ அல்லது கேப் கட்டணத்தை முயற்சிக்கவும், அல்லது MTC பயணத் திட்டத்தில் சரிபார்க்கவும்.' : 'Try the auto or cab fare, or check the MTC journey planner.' });
      const online = !user || body.guest ? null : await Promise.race([estimateBus(from,to,language).catch(() => null), new Promise((r) => setTimeout(() => r(null), 8000))]) as any;
      if (online?.status === 'ok') return Response.json(online);
      const miss = dir.unmatched.join(', ');
      return Response.json({ status:'unavailable', busOptions:[], alternativeMode:null,
        summary: miss ? (ta ? `"${miss}" என்ற இடத்தை பேருந்து நிறுத்தமாகக் கண்டுபிடிக்க முடியவில்லை.` : `We couldn't find a bus stop for "${miss}".`) : (ta ? 'இந்த வழிக்கு உறுதிப்படுத்தப்பட்ட பேருந்து இல்லை.' : 'No bus route could be confirmed for this journey.'),
        note: miss ? (ta ? 'அருகிலுள்ள பெரிய நிறுத்தம் அல்லது பகுதியின் பெயரை முயற்சிக்கவும், அல்லது MTC பயணத் திட்டத்தில் சரிபார்க்கவும்.' : 'Try a nearby major stop or area name, or check the MTC journey planner.') : (ta ? 'MTC பயணத் திட்டத்தில் சரிபார்க்கவும்.' : 'Check the MTC journey planner for other routes.') });
    }

    // Cab: the only AI mode. Receives the road distance in km (haversine x 1.3,
    // computed on the frontend) — never raw coordinates.
    if (mode === 'cab') {
      const km = Number(body.distanceKm);
      if (!Number.isFinite(km) || km <= 0) return Response.json({error:'Distance is required for a cab estimate'},{status:400});
      return Response.json(await estimateCab(km, language));
    }

    // Metro & Suburban: deterministic local calculation from the journey's From/To
    // coordinates (held in memory by the frontend, never stored). No AI, no API.
    if (mode === 'metro' || mode === 'train') {
      const fromCoords = coordsOf(body.fromCoords);
      const toCoords = coordsOf(body.toCoords);
      if (!fromCoords || !toCoords) return Response.json({error:'Place coordinates are required'},{status:400});
      // Metro is inside Chennai. Suburban lines run out to Tiruvallur, Chengalpattu, Gummidipoondi, Arakkonam etc.,
      // so they use a wider box (the frontend only lets people pick real stations anyway).
      const wide = (c) => c.lat >= 12.55 && c.lat <= 13.55 && c.lng >= 79.50 && c.lng <= 80.40;
      const okPlace = mode === 'metro'
        ? inChennai(fromCoords.lat, fromCoords.lng) && inChennai(toCoords.lat, toCoords.lng)
        : wide(fromCoords) && wide(toCoords);
      if (!okPlace) {
        return Response.json({error: mode === 'metro' ? 'Locations must be within Chennai' : 'Stations must be on the Chennai suburban network'},{status:400});
      }
      return Response.json(mode === 'metro' ? computeMetro(fromCoords, toCoords, language) : computeSuburban(fromCoords, toCoords, language));
    }

    // Auto: computed entirely on the frontend from the meter tariff — no backend call.
    return Response.json({error:'Auto fares are calculated on your device'},{status:400});
  } catch (error) {
    console.error('estimateFare error:', error);
    return Response.json({error:'Fare lookup failed. Please try again.'},{status:500});
  }
}