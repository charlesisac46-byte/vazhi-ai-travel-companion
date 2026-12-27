import { base44 } from '@/lib/appClient';
import { METRO_STATIONS, SUBURBAN_STATIONS } from '@/lib/stationData';
import { searchStations, resolveExactStation, titleCase } from '@/lib/stationSearch';
import { CALIBRATION } from '@/lib/geoFare';

const metroTamil = 'விமான நிலையம்|மீனம்பாக்கம்|நங்கநல்லூர் சாலை|ஆலந்தூர்|கிண்டி|சின்னமலை|சைதாப்பேட்டை|நந்தனம்|தேனாம்பேட்டை|ஏஜி டிஎம்எஸ்|ஆயிரம் விளக்கு|எல்ஐசி|அரசினர் தோட்டம்|சென்ட்ரல்|உயர் நீதிமன்றம்|மண்ணடி|வண்ணாரப்பேட்டை|தியாகராயா கல்லூரி|தண்டையார்பேட்டை|புதிய வண்ணாரப்பேட்டை|சுங்கச்சாவடி|காலடிப்பேட்டை|திருவொற்றியூர் தேரடி|திருவொற்றியூர்|விம்கோ நகர்|விம்கோ நகர் பணிமனை|ஈக்காட்டுத்தாங்கல்|அசோக் நகர்|வடபழனி|அரும்பாக்கம்|புறநகர் பேருந்து நிலையம்|கோயம்பேடு|திருமங்கலம்|அண்ணா நகர் கோபுரம்|அண்ணா நகர் கிழக்கு|ஷெனாய் நகர்|பச்சையப்பன் கல்லூரி|கீழ்ப்பாக்கம்|நேரு பூங்கா|எழும்பூர்|பரங்கிமலை'.split('|');
const suburbanTamil = 'சென்னை கடற்கரை|சென்னை கோட்டை|சென்னை பூங்கா|சென்னை எழும்பூர்|சென்னை சேத்துப்பட்டு|நுங்கம்பாக்கம்|கோடம்பாக்கம்|மாம்பலம்|சைதாப்பேட்டை|கிண்டி|பரங்கிமலை|பழவந்தாங்கல்|மீனம்பாக்கம்|திரிசூலம்|பல்லாவரம்|குரோம்பேட்டை|தாம்பரம் சானடோரியம்|தாம்பரம்|பெருங்களத்தூர்|வண்டலூர்|ஊரப்பாக்கம்|கூடுவாஞ்சேரி|பொத்தேரி|காட்டாங்குளத்தூர்|மறைமலை நகர்|சிங்கப்பெருமாள் கோவில்|பரனூர்|செங்கல்பட்டு|ராயபுரம்|வண்ணாரப்பேட்டை|கொருக்குப்பேட்டை|தண்டையார்பேட்டை|வஉசி நகர்|திருவொற்றியூர்|விம்கோ நகர்|கத்திவாக்கம்|எண்ணூர்|அத்திப்பட்டு புதுநகர்|அத்திப்பட்டு|நந்தியம்பாக்கம்|மீஞ்சூர்|அனுப்பம்பட்டு|பொன்னேரி|கவரைப்பேட்டை|கும்மிடிப்பூண்டி|சென்னை சென்ட்ரல்|பேசின் பாலம்|வியாசர்பாடி ஜீவா|பெரம்பூர்|பெரம்பூர் கேரேஜ்|பெரம்பூர் லோகோ|வில்லிவாக்கம்|கொரட்டூர்|பட்டரவாக்கம்|அம்பத்தூர்|திருமுல்லைவாயில்|அண்ணனூர்|ஆவடி|இந்து கல்லூரி|பட்டாபிராம்|நெமிலிச்சேரி|திருநின்றவூர்|வேப்பம்பட்டு|செவ்வாப்பேட்டை சாலை|புட்லூர்|திருவள்ளூர்|ஏகாட்டூர்|கடம்பத்தூர்|எஸ் பனம்பாக்கம்|மணவூர்|திருவாலங்காடு|மோசூர்|புளியமங்கலம்|அரக்கோணம்|திருத்தணி|பூங்கா நகர்|சிந்தாதிரிப்பேட்டை|சேப்பாக்கம்|திருவல்லிக்கேணி|கலங்கரை விளக்கம்|திருமயிலை|மந்தைவெளி|பசுமைவழிச் சாலை|கோட்டூர்புரம்|கஸ்தூரிபாய் நகர்|இந்திரா நகர்|திருவான்மியூர்|தரமணி|பெருங்குடி|வேளச்சேரி|புழுதிவாக்கம்'.split('|');
const stationEntries = (list, tamil, line) => list.map((p,i) => ({ en: titleCase(p.name), ta: tamil[i], lat: p.lat, lng: p.lng, line }));
const stations = [...stationEntries(METRO_STATIONS, metroTamil, 'metro'), ...stationEntries(SUBURBAN_STATIONS, suburbanTamil, 'train')];
const routeTamil = [['தி. நகர்','மெரினா கடற்கரை'],['எழும்பூர்','கிண்டி'],['சென்னை சென்ட்ரல் ரயில் நிலையம்','சென்னை விமான நிலையம்']];
const known = CALIBRATION.routes.flatMap((r,i) => [{en:r.from,ta:routeTamil[i][0],...r.a}, {en:r.to,ta:routeTamil[i][1],...r.b}]);
known.push({en:'Chennai Central railway station',ta:routeTamil[2][0],...CALIBRATION.routes[2].a},{en:'Chennai Airport',ta:routeTamil[2][1],...CALIBRATION.routes[2].b});
const norm = value => String(value || '').toLowerCase().replace(/[.\s]+/g,' ').trim();
let directory;
async function entries() {
  if (!directory) directory = base44.entities.Place.list('-created_date',500).then(places => [...known,...places.flatMap(p => [{en:p.name,ta:p.nameTamil},{en:p.area,ta:p.areaTamil}]).filter(p=>p.en)]).catch(() => { directory=null; return known; });
  return directory;
}
export async function searchLocalPlaces(query, lang, stationMode) {
  const q=norm(query); if (!q) return [];
  const matches=p=>norm(p.en).includes(q)||norm(p.ta).includes(q);
  const codeNames=stationMode ? searchStations(stationMode,query).map(p=>norm(p.name)) : [];
  const stationHits=stations.filter(p=>(!stationMode||p.line===stationMode)&&(matches(p)||codeNames.includes(norm(p.en))));
  const other=stationMode ? [] : (await entries()).filter(matches);
  const all=stationMode ? stationHits : [...other.filter(p=>p.lat!=null),...stationHits,...other.filter(p=>p.lat==null)];
  const seen=new Set();
  return all.filter(p=>{const key=norm(lang==='ta'?p.ta:p.en);if(!key||seen.has(key))return false;seen.add(key);return true;}).slice(0,8).map(p=>({...p,name:lang==='ta'?p.ta:p.en}));
}
export function exactLocalStation(mode, text, lang) {
  const q = norm(text);
  if (!q || !mode) return null;
  const exact = resolveExactStation(mode, text);
  const item = stations.find(p => p.line === mode && (norm(p.en) === q || norm(p.ta) === q || (exact && p.lat === exact.lat && p.lng === exact.lng)));
  return item ? { ...item, name: lang === 'ta' ? item.ta : item.en } : null;
}
export async function localPlace(text) {
  const q=norm(text);
  return (await entries()).find(p=>norm(p.en)===q||norm(p.ta)===q) || stations.find(p=>norm(p.en)===q||norm(p.ta)===q);
}