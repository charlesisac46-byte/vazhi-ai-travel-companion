import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/lib/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
export default function PageNotFound() {
  const {lang}=useLanguage(), location=useLocation(),navigate=useNavigate();
  const pageName=location.pathname.substring(1);
  const {data:authData,isFetched}=useQuery({queryKey:['user'],queryFn:async()=>{try{return {user:await base44.auth.me(),isAuthenticated:true};}catch{return {user:null,isAuthenticated:false};}}});
  return <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground"><div className="max-w-md w-full text-center space-y-5"><div className="flex justify-end"><LanguageToggle compact /></div><h1 className="text-7xl text-muted-foreground">404</h1><h2 className="text-2xl font-bold">{lang==='ta'?'பக்கம் கிடைக்கவில்லை':'Page not found'}</h2><p className="text-sm text-muted-foreground break-words">{lang==='ta'?`"${pageName}" என்ற பக்கம் இந்தச் செயலியில் கிடைக்கவில்லை.`:`The page "${pageName}" could not be found in this application.`}</p>{isFetched && authData?.isAuthenticated && authData.user?.role==='admin' && <div className="mt-8 p-4 bg-muted rounded-lg border border-border text-left text-sm"><p className="font-semibold">{lang==='ta'?'நிர்வாகக் குறிப்பு':'Admin Note'}</p><p>{lang==='ta'?'இந்தப் பக்கம் இன்னும் உருவாக்கப்படாமல் இருக்கலாம். அதை உருவாக்கும்படி உரையாடலில் கேளுங்கள்.':'This page may not have been implemented yet. Ask to implement it in chat.'}</p></div>}<button onClick={()=>navigate('/')} className="min-h-[44px] rounded-xl bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold">{lang==='ta'?'முகப்புக்குச் செல்':'Go home'}</button></div></div>;
}