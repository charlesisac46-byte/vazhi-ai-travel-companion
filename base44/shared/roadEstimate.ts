import { resolvePlace, routeDistance } from './geo.ts';
import { FARE_CONFIG, autoMeter, appFare, validRates } from './fareConfig.ts';
const AUTO_URL='https://tnsta.gov.in/notification/notification_tn_2IFKCPh_2023_03_29.pdf';
export async function estimateRoad(mode: 'auto'|'cab',from: string,to: string,language: string,fromCoords: any,base44: any,storedRates: any) {
  const ta = language === 'ta';
  if (!fromCoords && from.trim().toLowerCase() === to.trim().toLowerCase()) return {status:'unavailable',summary:ta?'வேறு புறப்படும் இடமும் சேருமிடமும் தரவும்.':'Enter different origin and destination places.',note:''};
  const places = await base44.entities.Place.list('-created_date',300);
  const origin = fromCoords || await resolvePlace(from,base44,places);
  if (!origin) return {status:'not_found',summary:ta?'இந்த இடத்தைக் கண்டுபிடிக்க முடியவில்லை. அருகிலுள்ள அடையாள இடத்தை முயற்சிக்கவும்.':"We couldn't find this place, try a nearby landmark",note:''};
  const destination = await resolvePlace(to,base44,places);
  if (!destination) return {status:'not_found',summary:ta?'இந்த இடத்தைக் கண்டுபிடிக்க முடியவில்லை. அருகிலுள்ள அடையாள இடத்தை முயற்சிக்கவும்.':"We couldn't find this place, try a nearby landmark",note:''};
  const {km,minutes,approximate} = await routeDistance(origin,destination,fromCoords ? null : from,to);
  const rates = validRates(storedRates) ? storedRates : FARE_CONFIG;
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',hourCycle:'h23'}).format(now));
  const peak = (hour >= 8 && hour < 11) || (hour >= 17 && hour < 21);
  const providers = mode === 'auto' ? rates.autoApps : rates.cab;
  const quotes = Object.values(providers).map((rate: any) => appFare(rate,km,minutes,rates.gstPct));
  const meter = autoMeter(km,now);
  const regularLow = Math.min(...quotes), regularHigh = Math.max(...quotes);
  const low = mode === 'auto' ? meter : regularLow;
  const high = mode === 'auto' ? Math.max(meter,Math.ceil(meter * FARE_CONFIG.auto.planningMultiplier),regularHigh) : (peak ? Math.min(regularHigh * 2,Math.ceil(regularHigh * FARE_CONFIG.peakMultiplier)) : regularHigh);
  const label = mode === 'auto' ? (ta?'வழக்கமான செயலி அல்லது தெருவிலான விலை':'Typical app or street price') : (ta?'வழக்கமான மதிப்பீடு':'Typical estimate');
  const notice = ta?'இரவு நேரக் கட்டணம் (இரவு 11 முதல் காலை 5 வரை), போக்குவரத்து, காத்திருப்பு நேரம் மற்றும் செயலியின் கூடுதல் கட்டணம் விலையை உயர்த்தலாம். இது ஒரு மதிப்பீடு.':'Night rates (11 PM to 5 AM), traffic, waiting time and app surge pricing can make the fare higher. This is an estimate.';
  const note = notice + (mode === 'auto' ? (ta?' அரசு மீட்டர் கட்டணத்தை மாற்றினால் விலையும் மாறலாம்.':' Fares may change if the government revises the meter rate.') : '');
  return {status:'ok',estimateLabel:true,summary:ta?`${km} கிமீ · ${approximate?'தோராயமான தூரம்':'சாலை வழித் தூரம்'}`:`${km} km · ${approximate?'approximate distance':'road distance'}`,sourceUrl:mode==='auto'?AUTO_URL:null,totalLow:low,totalHigh:high,distanceKm:km,officialMeterFare:mode==='auto'?meter:null,priceLabel:label,steps:[{title:mode==='auto'?(ta?'ஆட்டோ பயணம்':'Auto ride'):(ta?'சிறிய டாக்ஸி பயணம்':'Mini cab ride'),detail:ta?'நேரடி முன்பதிவு விலை அல்ல':'Not a live booking price',low,high,minutes}],note,verifiedSource:mode==='auto'};
}