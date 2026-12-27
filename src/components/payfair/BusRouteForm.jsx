import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
const fields = [{key:'number',en:'Bus number',ta:'பேருந்து எண்'},{key:'stops',en:'Stops, in travel order (comma-separated)',ta:'நிறுத்தங்கள், வரிசையில் (காற்புள்ளி பிரித்து)'},{key:'sourceUrl',en:'Route source link',ta:'வழித்தட ஆதார இணைப்பு'},{key:'distanceKm',en:'Full route distance in km (optional)',ta:'முழு வழித்தட தூரம் கிமீ (விருப்பம்)'},{key:'fareLow',en:'Known minimum fare (optional)',ta:'குறைந்த கட்டணம் (விருப்பம்)'},{key:'fareHigh',en:'Known maximum fare (optional)',ta:'அதிக கட்டணம் (விருப்பம்)'}];
export default function BusRouteForm({ route, onSave, onCancel, lang, saving }) {
  const [data,setData]=useState({number:'',stops:'',sourceUrl:'',distanceKm:'',fareLow:'',fareHigh:''});
  const [error,setError]=useState('');
  useEffect(()=>setData(route?{...route,stops:route.stops.join(', ')}:{number:'',stops:'',sourceUrl:'',distanceKm:'',fareLow:'',fareHigh:''}),[route]);
  const submit=async e=>{e.preventDefault();setError('');const stops=data.stops.split(',').map(s=>s.trim()).filter(Boolean);
    if(stops.length<2 || !/^https:\/\//i.test(data.sourceUrl)) {setError(lang==='ta'?'குறைந்தது இரண்டு நிறுத்தங்களும் https ஆதார இணைப்பும் தேவை.':'Enter at least two ordered stops and an https route source.');return;}
    const payload={number:data.number.trim(),stops,sourceUrl:data.sourceUrl.trim()};
    for(const field of ['distanceKm','fareLow','fareHigh']) if(data[field]!=='' && data[field]!=null)payload[field]=Number(data[field]);
    if(await onSave(payload)) setData({number:'',stops:'',sourceUrl:'',distanceKm:'',fareLow:'',fareHigh:''});
  };
  return <form onSubmit={submit} className="mt-4 space-y-3">{fields.map(f=><label key={f.key} className="block text-sm font-medium">{lang==='ta'?f.ta:f.en}<input required={['number','stops','sourceUrl'].includes(f.key)} type={['distanceKm','fareLow','fareHigh'].includes(f.key)?'number':'text'} min={f.key==='distanceKm'?'0.1':'0'} step="any" value={data[f.key]??''} onChange={e=>setData({...data,[f.key]:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-xl border border-input bg-background px-3 text-sm" /></label>)}
    {error&&<p className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button disabled={saving} type="submit">{saving?(lang==='ta'?'சேமிக்கிறது...':'Saving...'):(lang==='ta'?'சேமி':'Save route')}</Button><Button type="button" variant="outline" onClick={onCancel}>{lang==='ta'?'ரத்து செய்':'Cancel'}</Button></div>
  </form>;
}