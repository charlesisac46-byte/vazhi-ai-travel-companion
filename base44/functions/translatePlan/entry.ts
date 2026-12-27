import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';
import { makeAI } from '../../shared/openai.ts';
import { publicViewer, paidAIRestriction, validLocalPlans } from '../../shared/publicViewer.ts';

const text = { type:'string' };
const stop = { type:'object',properties:{name:text,description:text,duration:text,area:text},required:['name','description','duration','area'],additionalProperties:false };
const day = { type:'object',properties:{title:text,stops:{type:'array',items:stop}},required:['title','stops'],additionalProperties:false };
const full = { type:'object',properties:{id:text,title:text,summary:text,itinerary:{type:'array',items:day}},required:['id','title','summary','itinerary'],additionalProperties:false };
const short = { type:'object',properties:{id:text,title:text},required:['id','title'],additionalProperties:false };
const normalize = s => String(s||'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export default async function(req) {
  try {
    const base44=createClientFromRequest(req);
    const user=await publicViewer(base44);
    const input=await req.json();
    const accessError=paidAIRestriction(user,input.guest,input.language);
    if(accessError) return accessError;
    const guest=!user || input.guest===true;
    if(guest && !validLocalPlans(input.localPlans)) return Response.json({error:'Invalid local plans'},{status:400});
    const language=input.language, scope=input.scope, planIds=input.planIds;
    if(!['en','ta'].includes(language)||!['title','full'].includes(scope)||!Array.isArray(planIds)||!planIds.length||planIds.length>(scope==='full'?5:20)||planIds.some(id=>typeof id!=='string'||id.length>100)) return Response.json({error:'Invalid request'},{status:400});
    const plans=guest ? input.localPlans.filter(p=>planIds.includes(p.id)) : await Promise.all([...new Set(planIds)].map(id=>base44.entities.Plan.get(id)));
    if(!guest && plans.some(p=>!p||p.created_by_id!==user.id)) return Response.json({error:'Not found'},{status:404});
    const missing=plans.filter(p=>p.language!==language && !(p.translations?.[language] && (scope==='title'||p.translations[language].itinerary)));
    const places=scope==='full'&&missing.length ? await base44.entities.Place.list() : [];
    const dictionary=places.map(p=>({name:p.name,nameTamil:p.nameTamil,descriptionTamil:p.descriptionTamil,area:p.area,areaTamil:p.areaTamil}));
    let translated=[];
    if(missing.length) {
      const payload=missing.map(p=>{
        if(scope==='title') return {id:p.id,title:p.title};
        return {id:p.id,title:p.title,summary:p.summary||'',itinerary:(p.itinerary||[]).map(d=>({title:d.title||'',stops:(d.stops||[]).map(s=>({name:s.name||'',description:s.description||'',duration:s.duration||'',area:s.area||''}))}))};
      });
      const ai=makeAI(secrets.get('OPENAI_API_KEY'));
      const schema={type:'object',properties:{items:{type:'array',items:scope==='full'?full:short}},required:['items'],additionalProperties:false};
      const answer=await ai.json([{role:'system',content:`Translate Chennai travel plan text into simple natural ${language==='ta'?'Tamil script ONLY':'English ONLY'}. Keep all numbers and rupee amounts unchanged. Return identical ids and identical day/stop order and count. Translate every text field including place names, areas and durations. For matched places use the Tamil name, description and area in this directory when translating into Tamil: ${JSON.stringify(dictionary)}. No mixed language or commentary.`},{role:'user',content:JSON.stringify(payload)}],'translated_plans',schema);
      translated=answer.items||[];
    }
    const output=[];
    for(const p of plans) {
      if(p.language===language) continue;
      let translation=p.translations?.[language];
      if(!translation || (scope==='full'&&!translation.itinerary)) {
        const item=translated.find(x=>x.id===p.id);
        if(!item||!item.title) throw new Error('Incomplete translation');
        if(scope==='full') {
          if(item.itinerary?.length!==(p.itinerary||[]).length||item.itinerary.some((d,i)=>d.stops?.length!==(p.itinerary[i].stops||[]).length)) throw new Error('Incomplete itinerary');
          for(let i=0;i<item.itinerary.length;i++) for(let j=0;j<item.itinerary[i].stops.length;j++) {
            const original=p.itinerary[i].stops[j];
            const match=places.find(x=>normalize(x.name)===normalize(original.name)||normalize(x.nameTamil)===normalize(original.name));
            if(language==='ta'&&match) {
              if(match.nameTamil) item.itinerary[i].stops[j].name=match.nameTamil;
              if(match.descriptionTamil) item.itinerary[i].stops[j].description=match.descriptionTamil;
              if(match.areaTamil) item.itinerary[i].stops[j].area=match.areaTamil;
            }
          }
        }
        translation=scope==='full'?{title:item.title,summary:item.summary,itinerary:item.itinerary}:{...translation,title:item.title};
        const latest=guest ? p : await base44.entities.Plan.get(p.id);
        translation=latest.translations?.[language]?.itinerary ? latest.translations[language] : {...latest.translations?.[language],...translation};
        if(!guest) await base44.entities.Plan.update(p.id,{translations:{...latest.translations,[language]:translation}});
      }
      output.push({id:p.id,translation});
    }
    return Response.json({translations:output});
  }catch(e){console.error('translatePlan:',e);return Response.json({error:'Could not translate plan'},{status:500});}
}