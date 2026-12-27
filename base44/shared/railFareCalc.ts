// Deterministic fare calculations for Chennai Metro and Suburban/MRTS.
// No AI, no external API: all data is embedded and computed locally from the
// journey's From/To coordinates, which the frontend holds in memory only.
import { CMRL_STATIONS, CMRL_FARE_MATRIX } from './cmrlFareMatrix.ts';
import { METRO_STATION_COORDS } from './metroStationCoords.ts';
import { SUBURBAN_STATION_COORDS } from './suburbanStationCoords.ts';

const rad = Math.PI / 180;
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2));
}
// Road approximation as specified for the whole feature.
export const roadKm = (a, b) => haversineKm(a, b) * 1.3;

function nearest(list: { name: string; lat: number; lng: number }[], point: { lat: number; lng: number }) {
  let best: { name: string; lat: number; lng: number; km: number } | null = null;
  for (const s of list) {
    const km = haversineKm(point, s);
    if (!best || km < best.km) best = { name: s.name, lat: s.lat, lng: s.lng, km };
  }
  return best;
}

// Official Second Class Suburban slab, Southern Railway Circular No. 24 of 2025.
function suburbanFare(km: number): number {
  if (km <= 20) return 5;
  if (km <= 45) return 10;
  if (km <= 65) return 15;
  if (km <= 80) return 20;
  if (km <= 100) return 25;
  return 25 + 5 * Math.ceil((km - 100) / 20);
}

function clampPoint(p: { lat: number; lng: number } | null | undefined) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
  return { lat: p.lat, lng: p.lng };
}

// ---- Metro ---------------------------------------------------------------
export function computeMetro(from: { lat: number; lng: number }, to: { lat: number; lng: number }, language: string) {
  const a = clampPoint(from), b = clampPoint(to);
  if (!a || !b) return notFound(language);
  const fa = nearest(METRO_STATION_COORDS, a);
  const fb = nearest(METRO_STATION_COORDS, b);
  if (!fa || !fb) return notFound(language);
  const ta = language === 'ta';

  if (fa.name === fb.name) {
    return {
      status: 'nearby',
      alternativeMode: 'auto',
      summary: ta
        ? `இரண்டு இடங்களும் ஒரே நிலையத்திற்கு அருகில் உள்ளன (${fa.name}).`
        : `Both places are near the same station (${fa.name}).`,
      note: ta ? 'நடந்தே செல்லலாம் அல்லது ஆட்டோ, கார், பேருந்து எடுக்கலாம்.' : 'You can walk, or take an Auto, Cab or Bus instead.'
    };
  }

  const fromIndex = CMRL_STATIONS.indexOf(fa.name);
  const toIndex = CMRL_STATIONS.indexOf(fb.name);
  const farFrom = fa.km > 2, farTo = fb.km > 2;
  if (farFrom && farTo) {
    return {
      status: 'no_service',
      alternativeMode: 'auto',
      summary: ta
        ? 'இரு இடங்களும் எந்த மெட்ரோ நிலையத்திலிருந்தும் ~2 கி.மீ.க்கு மேல் உள்ளன. இந்த பயணத்திற்கு மெட்ரோ நடைமுறை விருப்பம் அல்ல.'
        : 'Both places are more than about 2 km from any Metro station, so Metro is not a practical option for this trip.',
      note: ta ? 'ஆட்டோ, கார் அல்லது பேருந்தை முயற்சிக்கவும்.' : 'Try an Auto, Cab or Bus instead.'
    };
  }
  if (fromIndex < 0 || toIndex < 0) return notFound(language);
  const fare = CMRL_FARE_MATRIX[fromIndex][toIndex];
  const rideKm = Math.round(roadKm(fa, fb) * 10) / 10;
  const walkStep = (station: string, km: number, first: boolean) => ({
    title: first ? (ta ? 'நிலையத்திற்கு நடந்து செல்லவும்' : 'Walk to station') : (ta ? 'நிலையத்திலிருந்து நடந்து செல்லவும்' : 'Walk from station'),
    detail: `${station} · ${km <= 0.05 ? (ta ? 'நேரடியாக நிலையத்தில்' : 'At station') : '~' + km.toFixed(1) + ' km'}`,
    low: 0, high: 0, minutes: Math.round(km * 12)
  });
  const stationary = [walkStep(fa.name, fa.km, true), {
    title: ta ? 'மெட்ரோ பயணம்' : 'Metro ride',
    detail: `${fa.name} → ${fb.name}`,
    low: fare, high: fare, minutes: null
  }, walkStep(fb.name, fb.km, false)];
  return {
    status: 'ok',
    estimateLabel: false,
    priceLabel: ta ? 'மெட்ரோ · இரண்டாம் வகுப்பு டோக்கன்' : 'Metro · Second Class token',
    totalLow: fare,
    totalHigh: fare,
    officialMeterFare: null,
    distanceKm: rideKm,
    steps: stationary,
    note: ta ? 'ஸ்மார்ட் கார்டில் 10% தள்ளுபடி. நிலைய இடைவெளி மதிப்பீடு மட்டுமே.' : 'A Smart Card gives 10% off. Station spacing is an estimate.',
    sourceUrl: null
  };
}

// ---- Suburban / MRTS -------------------------------------------------------
export function computeSuburban(from: { lat: number; lng: number }, to: { lat: number; lng: number }, language: string) {
  const a = clampPoint(from), b = clampPoint(to);
  if (!a || !b) return notFound(language);
  const fa = nearest(SUBURBAN_STATION_COORDS, a);
  const fb = nearest(SUBURBAN_STATION_COORDS, b);
  if (!fa || !fb) return notFound(language);
  const ta = language === 'ta';

  if (fa.name === fb.name) {
    return {
      status: 'nearby',
      alternativeMode: 'auto',
      summary: ta
        ? `இரண்டு இடங்களும் ஒரே நிலையத்திற்கு அருகில் உள்ளன (${fa.name}).`
        : `Both places are near the same station (${fa.name}).`,
      note: ta ? 'நடந்தே செல்லலாம் அல்லது ஆட்டோ, கார், பேருந்து எடுக்கலாம்.' : 'You can walk, or take an Auto, Cab or Bus instead.'
    };
  }

  const farFrom = fa.km > 3, farTo = fb.km > 3;
  if (farFrom || farTo) {
    return {
      status: 'no_service',
      alternativeMode: 'auto',
      summary: ta
        ? 'ஒரு இடம் எந்த புறநகர்/MRTS நிலையத்திலிருந்தும் ~3 கி.மீ.க்கு மேல் உள்ளது.'
        : 'One place is more than about 3 km from any Suburban or MRTS station.',
      note: ta ? 'ஆட்டோ, கார் அல்லது மெட்ரோவை முயற்சிக்கவும்.' : 'Try an Auto, Cab or Metro instead.'
    };
  }
  // Railway lines run close to a straight line, so use 1.05x (not the 1.3x road factor). Chennai Central to Tiruvallur is ~41 km by rail.
  const stationKm = haversineKm(fa, fb) * 1.05;
  const fare = suburbanFare(stationKm);
  const minutes = Math.round(stationKm / 35 * 60);
  const walkStep = (station: string, km: number, first: boolean) => ({
    title: first ? (ta ? 'நிலையத்திற்கு நடந்து செல்லவும்' : 'Walk to station') : (ta ? 'நிலையத்திலிருந்து நடந்து செல்லவும்' : 'Walk from station'),
    detail: `${station} · ${km <= 0.05 ? (ta ? 'நேரடியாக நிலையத்தில்' : 'At station') : '~' + km.toFixed(1) + ' km'}`,
    low: 0, high: 0, minutes: Math.round(km * 12)
  });
  const steps = [walkStep(fa.name, fa.km, true), {
    title: ta ? 'புறநகர் / MRTS ரயில்' : 'Suburban / MRTS ride',
    detail: `${fa.name} → ${fb.name} · ${stationKm.toFixed(1)} km`,
    low: fare, high: fare, minutes
  }, walkStep(fb.name, fb.km, false)];
  return {
    status: 'ok',
    estimateLabel: false,
    priceLabel: ta ? 'இரண்டாம் வகுப்பு · புறநகர்' : 'Second Class · Suburban',
    totalLow: fare,
    totalHigh: fare,
    officialMeterFare: null,
    distanceKm: Math.round(stationKm * 10) / 10,
    steps,
    note: ta
      ? 'வாங்கியதிலிருந்து 1 மணி நேரம் செல்லுபடியாகும். MRTS ரயில்கள் சென்னை கடற்கரை முதல் செயிண்ட் தாமஸ் மவுண்ட் வரை, மெட்ரோ நீலக் கோட்டுடன் இணைகின்றன.'
      : 'Ticket valid for 1 hour from purchase. MRTS trains run Chennai Beach to St. Thomas Mount, connecting to Metro\'s Blue Line.',
    sourceUrl: null
  };
}

function notFound(language: string) {
  return {
    status: 'not_found',
    summary: language === 'ta'
      ? 'இந்த இடங்களுக்கான இருப்பிடத்தைக் கண்டறிய முடியவில்லை.'
      : "We couldn't resolve these places to a location. Try a nearby landmark.",
    note: language === 'ta' ? 'தட்டச்சு செய்த விருப்பத்திலிருந்து ஒரு இடத்தைத் தேர்ந்தெடுக்கவும்.' : 'Pick a place from the suggestions below.'
  };
}