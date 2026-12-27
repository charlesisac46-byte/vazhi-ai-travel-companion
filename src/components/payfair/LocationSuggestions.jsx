import React from 'react';
import { Loader2 } from 'lucide-react';
export default function LocationSuggestions({ suggestions, searching, lang, pick }) {
  return <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-40 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
    {searching && !suggestions.length && <div className="flex gap-2 px-4 py-3 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" />{lang==='ta'?'தேடுகிறது…':'Searching…'}</div>}
    {suggestions.map((s,i)=><button key={i} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>pick(s)} className="w-full text-left px-4 py-3 min-h-[44px] text-sm hover:bg-secondary whitespace-normal break-words border-b border-border last:border-0">
      {s.name}
      {s.distanceM!=null && <span className="block text-sm text-muted-foreground">{lang==='ta'?`அருகிலுள்ள நிறுத்தம் · ${s.distanceM} மீ`:`Nearby stop · ${s.distanceM} m`}</span>}
      {s.line && <span className="block text-sm text-muted-foreground">{s.line==='metro'?(lang==='ta'?'மெட்ரோ':'Metro'):(lang==='ta'?'புறநகர் ரயில்':'Suburban train')}</span>}
    </button>)}
  </div>;
}