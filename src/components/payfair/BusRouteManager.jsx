import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import BusRouteForm from '@/components/payfair/BusRouteForm';
import { clearBusFareCache } from '@/lib/fareCache';
import BusRouteDeleteDialog from '@/components/payfair/BusRouteDeleteDialog';
export default function BusRouteManager({lang}) {
  const [routes,setRoutes]=useState([]),[editing,setEditing]=useState(null),[open,setOpen]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [deleteTarget,setDeleteTarget]=useState(null),[deleting,setDeleting]=useState(false),[deleteError,setDeleteError]=useState('');
  const reload=()=>base44.entities.BusRoute.list('-updated_date',500).then(setRoutes).catch(e=>setError(e.message));
  useEffect(()=>{reload();},[]);
  const save=async data=>{setSaving(true);setError('');try{
    if(editing?.id) await base44.entities.BusRoute.update(editing.id,data);
    else await base44.entities.BusRoute.create(data);
    clearBusFareCache();setEditing(null);await reload();return true;
  }catch(e){setError(e.message);}finally{setSaving(false);}};
  const remove=async()=>{if(!deleteTarget||deleting)return;
    setDeleting(true);setDeleteError('');try{await base44.entities.BusRoute.delete(deleteTarget.id);clearBusFareCache();setRoutes(previous=>previous.filter(r=>r.id!==deleteTarget.id));if(editing?.id===deleteTarget.id)setEditing(null);setDeleteTarget(null);}catch{setDeleteError(lang==='ta'?'வழித்தடத்தை நீக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.':'Could not delete this route. Please try again.');}finally{setDeleting(false);}};
  return <section className="mt-6 rounded-2xl border border-border bg-card p-4">
    <button type="button" onClick={()=>setOpen(!open)} aria-expanded={open} className="w-full min-h-[44px] text-left whitespace-normal break-words text-sm font-bold text-primary">{lang==='ta'?'பேருந்து வழித்தடங்களை நிர்வகி':'Manage bus routes'} · {routes.length}</button>
    {open&&<div><p className="text-sm text-muted-foreground mt-1">{lang==='ta'?'நீங்கள் சரிபார்த்த வழித்தடங்களையும் கட்டணங்களையும் சேர்க்கவும். பயண திசைப்படி நிறுத்தங்களை உள்ளிடவும்.':'Add checked routes in travel direction; enter fare or distance only when known.'}</p>
      {error&&<p role="alert" className="text-sm text-destructive mt-2">{error}</p>}
      <BusRouteForm key={editing?.id||'new'} route={editing} lang={lang} saving={saving} onSave={save} onCancel={()=>setEditing(null)}/>
      <div className="mt-4 max-h-64 overflow-y-auto space-y-2">{routes.map(r=><div key={r.id} className="rounded-xl border border-border p-2 text-sm"><p className="font-semibold">{r.number} · {r.stops?.join(' → ')}</p><div className="flex gap-2 mt-1"><Button size="sm" variant="outline" onClick={()=>setEditing(r)}>{lang==='ta'?'திருத்து':'Edit'}</Button><Button size="sm" variant="outline" onClick={()=>{setDeleteError('');setDeleteTarget(r);}}>{lang==='ta'?'நீக்கு':'Delete'}</Button></div></div>)}</div>
    </div>}
    <BusRouteDeleteDialog route={deleteTarget} lang={lang} deleting={deleting} error={deleteError} onCancel={()=>setDeleteTarget(null)} onConfirm={remove}/>
  </section>;
}