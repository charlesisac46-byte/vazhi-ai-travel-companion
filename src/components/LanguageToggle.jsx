import React from 'react';
import { useLanguage } from '@/lib/LanguageContext';
export default function LanguageToggle({ className = '', compact = false }) {
  const { lang, setLang } = useLanguage();
  return <div role="group" aria-label={lang === 'ta' ? 'மொழி' : 'Language'} className={'inline-flex items-center rounded-full bg-secondary p-0.5 text-sm font-semibold ' + className}>
    <button type="button" onClick={()=>setLang('en')} className={(compact?'px-2':'px-3')+' min-h-[44px] flex items-center justify-center rounded-full transition-colors '+(lang==='en'?'bg-primary text-primary-foreground':'text-secondary-foreground hover:bg-primary/10')} aria-pressed={lang==='en'}>EN</button>
    <button type="button" onClick={()=>setLang('ta')} className={(compact?'px-2':'px-3')+' min-h-[44px] flex items-center justify-center rounded-full transition-colors font-tamil '+(lang==='ta'?'bg-primary text-primary-foreground':'text-secondary-foreground hover:bg-primary/10')} aria-pressed={lang==='ta'}>தமிழ்</button>
  </div>;
}