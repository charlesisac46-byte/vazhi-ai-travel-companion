import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/lib/LanguageContext';
export default function BackHeader({ title, to }) {
  const navigate=useNavigate();const {lang}=useLanguage();
  return <div className="flex items-center gap-3 min-w-0"><button onClick={()=>{ if (window.history.state?.idx > 0) navigate(-1); else navigate(to || '/', { replace: true }); }} aria-label={lang==='ta'?'பின்செல்':'Back'} className="flex items-center justify-center w-11 h-11 rounded-full bg-secondary text-secondary-foreground shrink-0"><ArrowLeft className="w-5 h-5" /></button><h1 className="text-xl sm:text-2xl font-extrabold font-heading min-w-0 break-words">{title}</h1></div>;
}