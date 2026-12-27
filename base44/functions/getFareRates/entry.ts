import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';
import { FARE_CONFIG, validRates } from '../../shared/fareConfig.ts';
import { publicViewer } from '../../shared/publicViewer.ts';
const provider = {type:'object',additionalProperties:false,required:['base','includedKm','perKm','perMinute','bookingFee'],properties:Object.fromEntries(['base','includedKm','perKm','perMinute','bookingFee'].map(k=>[k,{type:'number'}]))};
const group = {type:'object',additionalProperties:false,required:['ola','uber','rapido'],properties:{ola:provider,uber:provider,rapido:provider}};
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await publicViewer(base44);
    const input = await req.json().catch(() => ({}));
    if (!user || input.guest) return Response.json({ rates: FARE_CONFIG, verifiedAt: null, sourceUrls: [], planningDefaults: true });
    const rows = await base44.asServiceRole.entities.FareRates.filter({key:'chennai'});
    const previous = rows[0];
    if (previous && previous.sourceUrls?.length && Date.now()-new Date(previous.verifiedAt).getTime()<24*60*60*1000) return Response.json({rates:previous.rates,verifiedAt:previous.verifiedAt,sourceUrls:previous.sourceUrls||[]});
    let rates = FARE_CONFIG, sources = [];
    try {
      const res = await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secrets.get('OPENAI_API_KEY')},body:JSON.stringify({model:'gpt-5.4-mini',tools:[{type:'web_search',user_location:{type:'approximate',country:'IN',region:'Tamil Nadu',city:'Chennai',timezone:'Asia/Kolkata'}}],tool_choice:'required',input:[{role:'system',content:'Search current published Chennai Ola, Uber and Rapido mini cab and auto fare components. Return only numbers actually supported by current public sources: base, includedKm, perKm, perMinute, bookingFee and GST percentage. For an unpublished component use the provided planning default, never invent a purported live tariff. Defaults: '+JSON.stringify(FARE_CONFIG)+'. These are indicative, not guaranteed quotes.'},{role:'user',content:'Chennai fare components for Ola, Uber and Rapido mini cab and auto today.'}],text:{format:{type:'json_schema',name:'chennai_fare_rates',strict:true,schema:{type:'object',additionalProperties:false,required:['cab','autoApps','gstPct'],properties:{cab:group,autoApps:group,gstPct:{type:'number'}}}}}})});
      if (!res.ok) throw new Error('Fare sources unavailable');
      const data = await res.json();
      const text = data.output_text || data.output?.filter(x=>x.type==='message').flatMap(x=>x.content||[]).map(x=>x.text||'').join('') || '';
      const parsed = JSON.parse(text);
      if (!validRates(parsed)) throw new Error('Invalid provider rates');
      rates = parsed;
      sources = [...new Set((data.output||[]).filter(x=>x.type==='message').flatMap(x=>x.content||[]).flatMap(x=>(x.annotations||[]).filter(a=>a.type==='url_citation').map(a=>a.url)).filter(u=>u?.startsWith('https://')))].slice(0,8);
      if (!sources.length) throw new Error('No verifiable source links');
    } catch (error) { console.warn('Using fare planning defaults:',error.message); rates=FARE_CONFIG; sources=[]; }
    if (!sources.length) return Response.json({rates:FARE_CONFIG,verifiedAt:null,sourceUrls:[],planningDefaults:true});
    const values = {key:'chennai',verifiedAt:new Date().toISOString(),rates,sourceUrls:sources};
    if (previous) await base44.asServiceRole.entities.FareRates.update(previous.id,values);
    else await base44.asServiceRole.entities.FareRates.create(values);
    return Response.json({rates,verifiedAt:values.verifiedAt,sourceUrls:sources});
  } catch (error) { console.error('getFareRates:',error); return Response.json({error:'Could not refresh rates'},{status:500}); }
}