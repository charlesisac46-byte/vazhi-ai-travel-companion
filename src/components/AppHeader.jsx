import React from 'react';
import LanguageToggle from '@/components/LanguageToggle';
import { useLanguage } from '@/lib/LanguageContext';
export default function AppHeader({ title, action, showLanguageToggle = true }) {
  const { lang } = useLanguage();
  return <div className="flex items-center justify-between gap-2 min-w-0">
    <div className="flex items-center gap-2 min-w-0 flex-1"><h1 className={'min-w-0 font-extrabold font-heading leading-snug break-words line-clamp-2 ' + (lang==='ta'?'text-lg':'text-xl sm:text-2xl')}>{title}</h1></div>
    <div className="flex items-center gap-1 shrink-0">{action}{showLanguageToggle && <LanguageToggle compact />}</div>
  </div>;
}