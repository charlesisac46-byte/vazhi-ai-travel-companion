import {STARTER_ROUTES} from './busRoutes.ts';
import {busFare,MTC_SOURCE} from './fareTables.ts';
import {BUNDLED_BUS_ROUTES} from './bundledBusRoutes.ts';
import {stopKey,matchStops} from './busMatch.ts';
import {nearbyStops} from './busNearby.ts';

type LL={lat:number,lng:number}|null|undefined;
const BASE=[...BUNDLED_BUS_ROUTES,...STARTER_ROUTES.map(r=>({...r,sourceUrl:r.source}))];
const RADII=[600,1200,2000];
const fareOption=(legs:number,km:number|undefined,low?:number,high?:number)=>{
  const e=km&&busFare(km/legs,legs);
  return {totalLow:Number.isFinite(low)&&low!>0?low!:e?.low??6*legs,totalHigh:Number.isFinite(high)&&high!>0?high!:e?.high??81*legs};
};
const r10=(m:number|undefined)=>m==null?undefined:Math.round(m/10)*10;
const cleanNo=(n:string)=>String(n).replace(/\s+(CT\d*|R\d*)$/i,'');

// Boarding/alighting set: key -> walk metres (undefined for name-only matches).
function stopSet(text:string,coords:LL,radius:number,keySet:Set<string>,nameSet:Set<string>){
  const m=new Map<string,number|undefined>();
  for(const s of nearbyStops(coords,radius)){const k=stopKey(s.name); if(keySet.has(k)&&!m.has(k)) m.set(k,s.distanceM);}
  for(const k of nameSet) if(!m.has(k)) m.set(k,undefined);
  return m;
}

function search(routes:any[],A:Map<string,any>,B:Map<string,any>){
  const seg=(r:any,i:number,j:number)=>r.distanceKm?Number(r.distanceKm)*(j-i)/(r.keys.length-1):undefined;
  const w=(v:any)=>v??0;
  let direct:any[]=[];
  for(const r of routes){
    let best:any=null;
    for(let i=0;i<r.keys.length;i++){ if(!A.has(r.keys[i])) continue;
      for(let j=i+1;j<r.keys.length;j++){ if(!B.has(r.keys[j])||r.keys[j]===r.keys[i]) continue;
        const walk=w(A.get(r.keys[i]))+w(B.get(r.keys[j]));
        if(!best||j-i<best.n||(j-i===best.n&&walk<best.walk)) best={i,j,n:j-i,walk};
        break;
      }
    }
    if(best) direct.push({type:'direct',busNumbers:[r.number],viaStops:[],sourceUrl:r.sourceUrl,boardAt:r.stops[best.i],alightAt:r.stops[best.j],walkFromM:r10(A.get(r.keys[best.i])),walkToM:r10(B.get(r.keys[best.j])),_n:best.n,_w:best.walk,...fareOption(1,seg(r,best.i,best.j),r.fareLow,r.fareHigh)});
  }
  direct.sort((a,b)=>a._n-b._n||a._w-b._w);
  if(direct.length) return direct;
  const through:any[]=[];
  const firstIn=(r:any)=>{let bi=-1;for(let i=0;i<r.keys.length;i++) if(A.has(r.keys[i])&&(bi<0||w(A.get(r.keys[i]))<w(A.get(r.keys[bi])))) bi=i; return bi;};
  const starts=routes.map(r=>({r,i:firstIn(r)})).filter(x=>x.i>=0);
  const ends=routes.map(r=>{let j=-1;for(let k=r.keys.length-1;k>=0;k--) if(B.has(r.keys[k])){j=k;break;} return {r,j};}).filter(x=>x.j>0);
  for(const s of starts){
    const reach=new Map<string,number>();
    s.r.keys.slice(s.i+1).forEach((k:string,n:number)=>{if(!reach.has(k)) reach.set(k,s.i+1+n);});
    for(const e of ends){
      if(cleanNo(e.r.number)===cleanNo(s.r.number)) continue;
      const t=e.r.keys.findIndex((k:string,n:number)=>n<e.j&&reach.has(k)); if(t<0) continue;
      const km=(seg(s.r,s.i,reach.get(e.r.keys[t])!)||0)+(seg(e.r,t,e.j)||0);
      through.push({type:'through',busNumbers:[s.r.number,e.r.number],viaStops:[e.r.stops[t]],sourceUrl:s.r.sourceUrl,secondSourceUrl:e.r.sourceUrl,boardAt:s.r.stops[s.i],alightAt:e.r.stops[e.j],walkFromM:r10(A.get(s.r.keys[s.i])),walkToM:r10(B.get(e.r.keys[e.j])),_w:w(A.get(s.r.keys[s.i]))+w(B.get(e.r.keys[e.j])),...fareOption(2,km||undefined)});
      if(through.length>60) break;
    }
    if(through.length>60) break;
  }
  return through.sort((a,b)=>a._w-b._w);
}

// Returns {result} on success, else {result:null, unmatched:[typed names, no coords, no match], outside:[places with coords but no stop within 2 km]}.
export function directoryBusResult(from:string,to:string,language:string,records:any[],fromCoords?:LL,toCoords?:LL) {
  const ta=language==='ta';
  const routes=[...records.filter(r=>r.number&&Array.isArray(r.stops)&&r.stops.length>=2&&/^https:\/\//.test(r.sourceUrl||'')),...BASE].map(r=>({...r,keys:r.stops.map(stopKey)}));
  const allKeys=[...new Set(routes.flatMap(r=>r.keys))];
  const keySet=new Set(allKeys);
  const nameA=matchStops(from,allKeys),nameB=matchStops(to,allKeys);
  let found:any[]=[],A=new Map(),B=new Map();
  for(const radius of (fromCoords||toCoords)?RADII:[0]){
    A=stopSet(from,fromCoords,radius,keySet,nameA); B=stopSet(to,toCoords,radius,keySet,nameB);
    if(!A.size||!B.size) continue;
    found=search(routes,A,B);
    if(found.length) break;
  }
  if(!found.length){
    const miss=(t:string,c:LL,m:Map<any,any>)=>!m.size?(c?'outside':'unmatched'):null;
    const ma=miss(from,fromCoords,A),mb=miss(to,toCoords,B);
    return {result:null,unmatched:[ma==='unmatched'&&from,mb==='unmatched'&&to].filter(Boolean) as string[],outside:[ma==='outside'&&from,mb==='outside'&&to].filter(Boolean) as string[]};
  }
  found=found.map(({_n,_w,...o})=>{const x:any={...o,busNumbers:o.busNumbers.map(cleanNo)}; if(x.walkFromM==null) delete x.walkFromM; if(x.walkToM==null) delete x.walkToM; return x;});
  found=[...new Map(found.map(o=>[o.busNumbers.join('-'),o])).values()].slice(0,5);
  return {unmatched:[],outside:[],result:{status:'ok',busOptions:found,totalLow:Math.min(...found.map(o=>o.totalLow)),totalHigh:Math.max(...found.map(o=>o.totalHigh)),sourceUrl:MTC_SOURCE,sourceDate:'2018-01-29',routeSourceUrl:found[0].sourceUrl,steps:[],summary:ta?'சேமித்த பேருந்து வழித்தடம்; நேரடி வருகை நேரமல்ல.':'Stored route directory; not live arrivals.',note:ta?'ஒவ்வொரு பேருந்திலும் ₹1 வரி உண்டு. நிலை மற்றும் பேருந்து வகைக்கு ஏற்ப சுமார் கட்டணம் மாறும்; ஏறும் முன் சரிபார்க்கவும்.':'Approximate fare includes ₹1 cess per boarding. Route stages and bus class may change the amount; confirm before boarding.'}};
}