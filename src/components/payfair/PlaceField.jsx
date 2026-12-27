import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Locate, Loader2, MapPin, TrainFront } from 'lucide-react';
import { getCurrentPosition } from '@/lib/geolocation';
import { searchLocalPlaces, exactLocalStation } from '@/components/payfair/localPlaces';
import LocationSuggestions from '@/components/payfair/LocationSuggestions';
import { base44 } from '@/lib/appClient';
export default function PlaceField({ id,label,value,onChange,placeholder,allowLocate,onLocate,locError,showLocationFrom,disableMapPin,stationMode,picked,lang,busNearest,dismissKey }) {
  const [suggestions,setSuggestions]=useState([]), [searching,setSearching]=useState(false), [open,setOpen]=useState(false), [nearNote,setNearNote]=useState('');
  const request=useRef(0);
  useEffect(()=>{request.current++;setOpen(false);setSuggestions([]);},[dismissKey,lang,stationMode]);
  const suggest=async text=>{const token=++request.current;const matches=await searchLocalPlaces(text,lang,stationMode);if(token!==request.current)return;setSuggestions(matches);setOpen(matches.length>0 && document.activeElement?.id===id);};
  const pick=item=>{request.current++;onChange(item.name,Number.isFinite(item.lat)&&Number.isFinite(item.lng)?{lat:item.lat,lng:item.lng}:null);setOpen(false);setSuggestions([]);};
  const change=e=>{const text=e.target.value;onChange(text,null);const exact=exactLocalStation(stationMode,text,lang);if(exact)pick(exact);else suggest(text);};
  const findNearest=async()=>{
    setNearNote('');setSearching(true);setOpen(true);
    try {const res=await base44.functions.invoke('nearestBusStop',await getCurrentPosition());const stops=res.data?.stops||[];
      setSuggestions(stops);setOpen(stops.length>0);
    } catch {setOpen(false);setNearNote(lang==='ta'?'இருப்பிடம் கிடைக்கவில்லை. நிறுத்தத்தின் பெயரைத் தட்டச்சு செய்யவும்.':"Couldn't get your location. Type the stop name instead.");}
    finally {setSearching(false);}
  };
  return <div>
    <Label htmlFor={id} className="text-sm">{label}</Label>
    <div className="relative mt-1.5">
      <Input id={id} value={value} onChange={change} onFocus={()=>suggest(value)} onBlur={()=>{request.current++;setOpen(false);}} placeholder={placeholder} autoComplete="off" className="h-12 pr-11 text-sm" />
      {allowLocate?<button type="button" onClick={onLocate} disabled={disableMapPin} aria-label={showLocationFrom} className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 min-h-[44px] flex items-center justify-center rounded-full text-accent hover:bg-accent/10 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        {disableMapPin?<Loader2 className="w-5 h-5 animate-spin"/>:<Locate className="w-5 h-5"/>}
      </button>:stationMode?<TrainFront className={'absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none '+(picked?'text-accent':'text-muted-foreground')}/>:<MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none"/>}
      {(open||searching)&&<LocationSuggestions suggestions={suggestions} searching={searching} lang={lang} pick={pick}/>}
    </div>
    {locError&&<p className="text-sm text-destructive mt-1.5">{locError}</p>}
    {busNearest&&<button type="button" onClick={findNearest} className="mt-1.5 min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-accent"><MapPin className="w-4 h-4"/>{lang==='ta'?'அருகிலுள்ள பேருந்து நிறுத்தம்':'Use nearest bus stop'}</button>}
    {nearNote&&<p className="text-sm text-muted-foreground mt-1">{nearNote}</p>}
    {stationMode&&value.trim()&&!picked&&!open&&<p className="text-sm text-muted-foreground mt-1.5">{lang==='ta'?'பட்டியலில் இருந்து ஒரு நிலையத்தைத் தேர்ந்தெடுக்கவும்.':'Pick a station from the list.'}</p>}
  </div>;
}