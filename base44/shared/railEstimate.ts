import {LINES,lineKm} from './railData.ts';
import {lookup,key} from './placeLookup.ts';
import {CMRL_SOURCE,metroFare,trainFare} from './fareTables.ts';
const GUIDE_URL = 'https://media.base44.com/files/public/6ab8dff5d9bf7c0103173064/c872725c4_Chennai_Metro_MRTS_Suburban_Guide.pdf';
function itinerary(mode: string, from: string, to: string) {
  const eligible = Object.entries(LINES).filter(([line]) => mode === 'metro' ? ['blue','green'].includes(line) : !['blue','green'].includes(line));
  for (const [line,names] of eligible) {
    const i=names.findIndex(n=>key(n)===key(from)),j=names.findIndex(n=>key(n)===key(to));
    if(i>=0&&j>=0&&i!==j) return {km:Math.abs(lineKm(line,i)-lineKm(line,j)),route:[],walk:false,mrtsOnly:line==='mrts'};
  }
  const nodes = new Map<string, {name:string;edges:{to:string;km:number;line:string}[]}>();
  for (const [line,names] of eligible) for (let i=0;i<names.length;i++) {
    const id = key(names[i]);
    if (!nodes.has(id)) nodes.set(id,{name:names[i],edges:[]});
    if (i) {
      const prev = key(names[i-1]); const km = Math.max(0.1,lineKm(line,i)-lineKm(line,i-1));
      nodes.get(prev)!.edges.push({to:id,km,line}); nodes.get(id)!.edges.push({to:prev,km,line});
    }
  }
  // Park Town to Chennai Park is a walking transfer, not a through train.
  if (mode === 'train') {
    const transfers = [['Park Town','Chennai Park'],['Chennai Park','Chennai Central']];
    for(const [a,b] of transfers) if(nodes.has(key(a)) && nodes.has(key(b))) {
      nodes.get(key(a))!.edges.push({to:key(b),km:0.5,line:'walk'});
      nodes.get(key(b))!.edges.push({to:key(a),km:0.5,line:'walk'});
    }
  }
  const origin=key(from),dest=key(to);
  if (!nodes.has(origin)||!nodes.has(dest)||origin===dest) return null;
  const queue=[origin], best=new Map([[origin,{distance:0,route:[] as any[]}]]);
  while(queue.length){
    queue.sort((a,b)=>best.get(a)!.distance-best.get(b)!.distance);
    const u=queue.shift()!; if(u===dest)break;
    for(const edge of nodes.get(u)!.edges){
      const distance=best.get(u)!.distance+edge.km+(edge.line==='walk'?0.5:0);
      if(distance < (best.get(edge.to)?.distance??Infinity)) {best.set(edge.to,{distance,route:[...best.get(u)!.route,{...edge,at:nodes.get(u)!.name}]});if(!queue.includes(edge.to))queue.push(edge.to);}
    }
  }
  const found=best.get(dest);return found ? {km:found.route.reduce((sum:any,e:any)=>sum+e.km,0),route:found.route,walk:found.route.some((e:any)=>e.line==='walk'),mrtsOnly:found.route.every((e:any)=>e.line==='mrts')} : null;
}
export function estimateRail(mode: 'metro'|'train', from: string, to: string, language: string) {
  const ta=language==='ta', a=lookup(from,mode),b=lookup(to,mode);
  const no = (status: string) => ({status,alternativeMode:'auto',summary:ta?'இந்த இடங்களுக்கு அருகில் உறுதிப்படுத்தப்பட்ட ரயில் நிலையப் பயணம் இல்லை.':'No confirmed nearby station-to-station journey for these places.',note:ta?'மாற்றாக ஆட்டோ கட்டணத்தைப் பார்க்கவும்.':'Try an auto fare instead.'});
  if(!a||!b) return no('no_service');
  const path=itinerary(mode,a.station,b.station);
  if(!path) return no('no_service');
  const fareInfo=mode==='metro'?{fare:metroFare(path.km),reference:false}:trainFare(a.station,b.station,path.km,path.mrtsOnly);
  const fare=fareInfo.fare;
  const transit=mode==='metro'?(ta?'மெட்ரோ பயணம்':'Metro ride'):(ta?'புறநகர் / MRTS ரயில்':'Suburban / MRTS ride');
  const walkSteps=(station:string,km:number,first:boolean)=>({title:first?(ta?'நிலையத்திற்கு நடந்து செல்லவும்':'Walk to station'):(ta?'நிலையத்திலிருந்து நடந்து செல்லவும்':'Walk from station'),detail:`${station} · ${km ? `~${km} km` : (ta?'நேரடியாக நிலையத்தில்':'At station')}`,low:0,high:0,minutes:km?Math.round(km*12):0});
  const steps=[walkSteps(a.station,a.km,true),{title:transit,detail:`${a.station} → ${b.station}${path.walk ? (ta?' · இடையில் நடை மாற்றம்':' · walking interchange') : ''}`,low:fare,high:fare,minutes:null},walkSteps(b.station,b.km,false)];
  return {status:'ok',summary:ta?'வழிகாட்டி அடிப்படையிலான சுமார் கட்டணம்; சரியான பயணச்சீட்டு விலையை நிலையத்தில் சரிபார்க்கவும்.':'Indicative guide-based fare; check the exact ticket price at the station.',sourceUrl:mode==='metro'?CMRL_SOURCE:GUIDE_URL,sourceDate:mode==='metro'?'2021-02-22':'2026-09-29',stationFrom:a.station,stationTo:b.station,stationFromKm:a.km,stationToKm:b.km,distanceKm:Math.round(path.km*10)/10,totalLow:fare,totalHigh:fare,steps,note:ta?'நிலைய இடைவெளி மற்றும் அருகிலுள்ள பகுதி மதிப்பீடு மட்டுமே. உண்மையான கட்டணம் மற்றும் அட்டவணையை நிலையத்தில் உறுதிசெய்க.':'Station spacing and neighbourhood proximity are approximations. Confirm the fare and timetable at the station.'};
}