import { roadDistance, autoFare, cabFare, chennaiHour } from '@/lib/geoFare';

export default async function roadFareResult(mode, a, b, lang) {
  const distance = await roadDistance(a, b);
  const fare = (mode === 'auto' ? autoFare : cabFare)(distance.km, chennaiHour());
  const ta = lang === 'ta';
  const notes = [ta ? 'பயணத் திட்டத்திற்கான மதிப்பீடு மட்டுமே. போக்குவரத்து, காத்திருப்பு மற்றும் விலை மாற்றங்களைப் பொறுத்து கட்டணம் மாறும்.' : 'A planning estimate. Traffic, waiting and price changes affect the fare.'];
  if (fare.peak) notes.push(ta ? 'நெரிசல் நேரத்தில் அதிகபட்ச மதிப்பீடு 10% உயர்த்தப்பட்டுள்ளது.' : 'The high end includes a 10% peak-hour increase.');
  if (fare.night) notes.push(ta ? 'இரவு நேரக் கட்டணங்கள் அதிகமாக இருக்கலாம்.' : 'Night rates may be higher.');
  return {
    status: 'ok', estimateLabel: true,
    priceLabel: mode === 'auto' ? (ta ? 'ஆட்டோ · வழக்கமான ஆப் / தெரு கட்டணம்' : 'Auto · typical app / street price') : (ta ? 'கார் (மினி) · வழக்கமான ஆப் கட்டணம்' : 'Cab (Mini) · typical app fare'),
    typicalFare: fare.typical, totalLow: fare.low, totalHigh: fare.high,
    distanceKm: Math.round(distance.km * 10) / 10,
    minutes: Math.round(distance.minutes), approximate: distance.approximate,
    peak: fare.peak, night: fare.night, officialMeterFare: null,
    sourceUrl: null, steps: [], note: notes.join(' ')
  };
}