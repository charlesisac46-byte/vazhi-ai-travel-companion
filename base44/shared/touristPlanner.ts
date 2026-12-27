// Tourist-only checks; no other planning options or fare calculations are changed.
import { coordinates, key } from './placeLookup.ts';
import { roadKm } from './roadDistances.ts';
import { haversine } from './geo.ts';
const ROUTES = [
  { en: 'Old Chennai and the coast', ta: 'பழைய சென்னையும் கடற்கரையும்', stops: [['Kakada Ramprasad',480,'breakfast'],['Fort Museum at Fort St. George',600,'sight'],['Gujarati Mandal',780,'lunch'],['Armenian Church',900,'sight'],['Marina Beach',1080,'sight']] },
  { en: 'Egmore and Tamil heritage', ta: 'எழும்பூரும் தமிழ்ப் பாரம்பரியமும்', stops: [['Guest Hotel, Kilpauk',480,'breakfast'],['Egmore Government Museum',600,'sight'],['Connemara Public Library',690,'sight'],['Nair Mess',780,'lunch'],['Valluvar Kottam',900,'sight']] },
  { en: 'Mylapore and Santhome', ta: 'மயிலாப்பூரும் சாந்தோமும்', stops: [['Mami Tiffin Stall',480,'breakfast'],['Kasi Vinayaga Mess',780,'lunch'],['Ramakrishna Math, Mylapore',870,'sight'],['Kapaleeshwarar Temple',960,'sight'],['San Thome Basilica',1005,'sight']] },
  { en: 'Heritage and evening birds', ta: 'பாரம்பரியமும் மாலைப் பறவைகளும்', stops: [['Guest Hotel, Kilpauk',480,'breakfast'],['Egmore Government Museum',600,'sight'],['Cafe Central',780,'lunch'],['Rajaji Hall',900,'sight'],['Parrot Sudarson (Birdman of Chennai)',1020,'sight']] }
];
// Approximate neighbourhood centres for the remaining Tourist route areas.
const AREA_POINTS = { sowcarpet:[13.099,80.279], georgetown:[13.095,80.286], broadway:[13.096,80.283], parrys:[13.092,80.289], marina:[13.05,80.282], santhome:[13.033,80.278], annasalai:[13.069,80.273], chintadripet:[13.077,80.272] };
const money = value => Math.round(value*100)/100;
const stopCost = (stop, size) => money(Math.max(0,Number(stop.place.typicalCost)||0)*size);
const nameKey = value => String(value||'').normalize('NFKC').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/[^\p{L}\p{M}\p{N}]/gu,'');
function identities(places) {
  // Union all matching id/English/Tamil aliases, including transitive duplicates.
  const parent=new Map();
  const root=value=>{ if(!parent.has(value))parent.set(value,value); const next=parent.get(value); if(next!==value)parent.set(value,root(next)); return parent.get(value); };
  const aliases=p=>[p.id&&`id:${p.id}`,...[p.name,p.nameTamil].map(nameKey).filter(Boolean).map(n=>`name:${n}`)].filter(Boolean);
  for(const p of places){ const keys=aliases(p); for(const alias of keys)parent.set(root(alias),root(keys[0])); }
  return p=>root(aliases(p)[0]);
}
function approximateKm(a,b) {
  const pa=coordinates(a.area)||AREA_POINTS[key(a.area)],pb=coordinates(b.area)||AREA_POINTS[key(b.area)];
  if(!pa||!pb)return Infinity; // Unknown distance is not silently accepted.
  const roads=[roadKm(a.area,b.area),roadKm(b.area,a.area)].filter(n=>Number.isFinite(n));
  const estimate=roads.length?Math.max(...roads):haversine({lat:pa[0],lng:pa[1]},{lat:pb[0],lng:pb[1]})*1.35;
  return money(estimate+2); // Allow 2 km for uncertainty within neighbourhoods.
}
const LEVEL = {low:0,medium:1,high:2};
const slotOf = minute => minute < 720 ? 'morning' : minute < 1020 ? 'afternoon' : 'evening';
function timeText(minute, lang) {
  const h=Math.floor(minute/60), m=String(minute%60).padStart(2,'0');
  return lang==='ta' ? `${h<12?'காலை':h<16?'பிற்பகல்':'மாலை'} ${h%12||12}:${m}` : `${h%12||12}:${m} ${h<12?'AM':'PM'}`;
}
function local(p, field, lang) { return lang==='ta' ? (p[field+'Tamil'] || '') : (p[field] || ''); }
function reason(p, role, lang) {
  if(role==='breakfast')return lang==='ta'?'உள்ளூர் காலை உணவுடன் நாளைத் தொடங்குங்கள்.':'Start the day with a local Chennai breakfast.';
  if(role==='lunch')return lang==='ta'?'பயணத்தின் நடுவில் உள்ளூர் உணவுடன் ஓய்வெடுங்கள்.':'Pause for a local lunch between nearby sights.';
  const text={temple:['Experience Chennai’s living temple traditions.','சென்னையின் கோயில் மரபுகளை அறிந்துகொள்ளுங்கள்.'],museum:['Discover the city’s history through its collections.','அருங்காட்சிப் பொருட்கள் வழியாக நகரின் வரலாற்றை அறியுங்கள்.'],beach:['Enjoy Chennai’s iconic coastline in cooler light.','இதமான நேரத்தில் சென்னையின் புகழ்பெற்ற கடற்கரையை ரசிக்கலாம்.'],church:['Discover Chennai’s historic Christian heritage.','சென்னையின் வரலாற்றுச் சிறப்புமிக்க கிறிஸ்தவப் பாரம்பரியத்தை அறியலாம்.'],heritage:['See a distinctive part of Chennai’s heritage.','சென்னையின் தனித்துவமான பாரம்பரியத்தை காணலாம்.']};
  return (text[p.category]||['Discover a quieter local side of Chennai.','சென்னையின் அமைதியான உள்ளூர் அனுபவத்தை அறியலாம்.'])[lang==='ta'?1:0];
}
export async function buildTouristPlan(base44, input) {
  const {budget,groupSize,tripLength,language}=input;
  if(!Number.isFinite(budget)||budget<100||!Number.isInteger(groupSize)||groupSize<1||groupSize>50||!Number.isInteger(tripLength)||tripLength<1||tripLength>7) return {error:language==='ta'?'செல்லுபடியான பட்ஜெட், குழு அளவு மற்றும் நாட்களை உள்ளிடுங்கள்.':'Enter a valid budget, group size and number of days.'};
  const places=await base44.entities.Place.list('-created_date',300);
  const byName=new Map(places.map(p=>[p.name,p]));
  const routes=ROUTES.map(route=>({...route,stops:route.stops.map(([name,time,role])=>({place:byName.get(name),time,role}))})).filter(r=>r.stops.every(s=>s.place&&s.place.nameTamil&&s.place.areaTamil));
  const reserve=75*groupSize*tripLength;
  const selected=[],used=new Set(),identity=identities(places);
  const unavailable=()=>({error:language==='ta'?'மீண்டும் வரும் இடங்கள் இல்லாமல், அருகிலுள்ள இடங்களுடன் இந்த நாட்களுக்கு திட்டம் அமைக்க முடியவில்லை. குறைவான நாட்களைத் தேர்ந்தெடுக்கவும்.':'The available nearby places cannot support this many distinct days without repeats. Try fewer days.'});
  for(let day=0;day<tripLength;day++) {
    const route=routes[day%routes.length];
    if(!route)return unavailable();
    // Check the recorded crowd level against alternative valid slots. Meals retain
    // their service time; temples use 4 PM after reopening, beaches use the evening.
    const stops=route.stops.filter(s=>{
      const id=identity(s.place);
      if(used.has(id))return false;
      used.add(id);return true;
    }).slice(0,5).map(s=>{
      const p=s.place; const current=slotOf(s.time);
      const valid=p.category==='beach'?['evening']:s.role==='sight'&&!p.name.includes('Parrot')?['morning','afternoon']:[current];
      const ranks=valid.map(slot=>LEVEL[p.crowdByTime?.[slot]]).filter(n=>n!==undefined);
      const rank=LEVEL[p.crowdByTime?.[current]];
      return {...s,crowdConstraint:rank!==undefined&&ranks.length>0&&rank>Math.min(...ranks)};
    });
    const nearby=[];
    for(const stop of stops)if(nearby.every(other=>approximateKm(stop.place,other.place)<=10))nearby.push(stop);
    if(!nearby.length)return unavailable();
    selected.push({...route,stops:nearby});
  }
  const sumStops=()=>money(selected.flatMap(r=>r.stops).reduce((sum,s)=>sum+stopCost(s,groupSize),0));
  let removals=0;
  while(money(sumStops()+reserve)>budget&&removals<3){
    // Meals are essential; sightseeing is optional, but never empty a day.
    const optional=selected.flatMap(day=>day.stops.length>1?day.stops.filter(s=>s.role==='sight'&&stopCost(s,groupSize)>0).map(stop=>({day,stop})):[])
      .sort((a,b)=>stopCost(b.stop,groupSize)-stopCost(a.stop,groupSize));
    if(!optional.length)break;
    const {day,stop}=optional[0];day.stops=day.stops.filter(s=>s!==stop);removals++;
  }
  const visitTotal=sumStops(),total=money(visitTotal+reserve),remaining=money(budget-total);
  if(!Number.isFinite(total)||total>budget)return {error:language==='ta'?'இந்தத் திட்டத்தின் செலவு உங்கள் பட்ஜெட்டை மீறுகிறது. குறைவான இடங்களைத் தேர்ந்தெடுக்கவும் அல்லது பட்ஜெட்டை உயர்த்தவும்':'This plan is above your budget. Try fewer stops or a higher budget'};
  // Validate the final plan after trimming, not just its initial draft.
  const finalIds=new Set();
  for(const day of selected){
    if(!day.stops.length||day.stops.length>5)return unavailable();
    for(const stop of day.stops){
      const id=identity(stop.place);if(finalIds.has(id))return unavailable();finalIds.add(id);
      if(day.stops.some(other=>approximateKm(stop.place,other.place)>10))return unavailable();
    }
  }
  const make = lang => ({
    title:lang==='ta'?`${tripLength} நாள் சென்னை சுற்றுலா`:`${tripLength}-Day Chennai Tourist Trip`,
    summary:lang==='ta'?`மொத்த மதிப்பிட்ட செலவு: ₹${total}. மீதமுள்ள பட்ஜெட்: ₹${remaining}. ${groupSize} பேருக்கான ${tripLength} நாள் பயணம். இடங்கள் மற்றும் உணவின் செலவு ₹${visitTotal}; பயண ஒதுக்கீடு ₹${reserve}. தங்குமிடம் மற்றும் இரவு உணவு சேர்க்கப்படவில்லை. இடங்களின் நேரமும் கட்டணமும் மாறலாம்; செல்லும் முன் உறுதிப்படுத்துங்கள்.`:`Total estimated cost: ₹${total}. Remaining budget: ₹${remaining}. A ${tripLength}-day trip for ${groupSize} people. Stops and meals cost ₹${visitTotal}; travel reserve is ₹${reserve}. Accommodation and dinner are not included. Opening hours and ticket prices may change; check before visiting.`,
    itinerary:selected.map((r,index)=>({day:index+1,title:r[lang],stops:r.stops.map(s=>{
      const p=s.place; const amount=Math.max(0,Number(p.typicalCost)||0);
      let tip=lang==='ta'?'திறக்கும் நேரத்தை முன்கூட்டியே உறுதிப்படுத்துங்கள்.':'Confirm opening hours before visiting.';
      if(p.category==='temple')tip=lang==='ta'?'தோள்களையும் முழங்கால்களையும் மறைக்கும் உடை அணியுங்கள்; காலணிகளை வெளியே விடுங்கள்.':'Cover shoulders and knees; leave footwear outside.';
      else if(p.category==='museum')tip=lang==='ta'?`பட்டியலிட்ட நுழைவுக் கட்டணம் நபருக்கு ₹${amount}; விடுமுறை நாள் மற்றும் தற்போதைய கட்டணத்தை உறுதிப்படுத்துங்கள்.`:`Listed entry estimate: ₹${amount} per person; confirm current tickets and closure days.`;
      else if(p.name.includes('Parrot'))tip=lang==='ta'?'மாலை 4:30 முதல் 6:30 வரை மட்டும்; அமைதியாக இருங்கள், பறவைகளைத் தொந்தரவு செய்யாதீர்கள்.':'Visit only between 4:30 and 6:30 PM; stay quiet and do not disturb the birds.';
      else if(s.role!=='sight')tip=lang==='ta'?'உணவு கிடைக்கும் நேரம் மற்றும் விலையை உறுதிப்படுத்துங்கள்.':'Confirm meal service times and prices.';
      else if(p.category==='beach')tip=lang==='ta'?'கடலில் நீந்த வேண்டாம்; குடிநீர் எடுத்துச் செல்லுங்கள்.':'Avoid swimming in the sea; carry drinking water.';
      if(s.crowdConstraint) tip += lang==='ta'?' இந்த நேரம் பாதையையும் திறக்கும் நேரத்தையும் பொருத்தது; கூட்டம் இருக்கலாம்.':' This slot fits the route and opening times; some crowds may remain.';
      return {placeId:p.id,name:local(p,'name',lang),area:local(p,'area',lang),description:reason(p,s.role,lang),estimatedCost:stopCost(s,groupSize),time:timeText(s.time,lang),duration:lang==='ta'?'சுமார் 30 நிமிடம்':'About 30 minutes',tip,type:s.role==='sight'?'place':'meal'};
    })}))
  });
  const en=make('en'),ta=make('ta'),chosen=language==='ta'?ta:en;
  return {plan:{...chosen,days:chosen.itinerary,totalEstimatedCost:total,remainingBudget:remaining,touristReserve:reserve,translations:{en,ta}}};
}