import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/lib/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { quotaMessage } from '@/lib/guestSession';
import { Button } from '@/components/ui/button';
export default function GuestAccountCard() {
  const { lang } = useLanguage(), { isGuest } = useAuth(), location = useLocation();
  const [reason, setReason] = useState(null);
  useEffect(() => { const show = e => setReason(e.detail); window.addEventListener('vazhi-account-needed', show); return () => window.removeEventListener('vazhi-account-needed', show); }, []);
  useEffect(() => setReason(null), [location.pathname]);
  if (!isGuest || !reason) return null;
  return <aside role="status" className="fixed z-[60] top-4 inset-x-4 mx-auto max-w-sm rounded-2xl border border-border bg-card text-card-foreground p-4 shadow-lg">
    <p className="text-sm font-semibold">{reason === 'ai' ? (lang === 'ta' ? 'செயற்கை நுண்ணறிவு வசதிகளைப் பயன்படுத்த உள்நுழையவும்.' : 'Sign in to use AI features.') : reason === 'quota' ? quotaMessage(lang) : lang === 'ta' ? 'இதை மற்ற சாதனங்களிலும் சேமிக்க உள்நுழையவும்' : 'Sign in to save this across devices'}</p>
    <div className="flex flex-wrap gap-2 mt-3"><Button asChild className="min-h-[44px]"><Link to="/login">{lang === 'ta' ? 'உள்நுழை' : 'Sign in'}</Link></Button><Button variant="outline" className="min-h-[44px]" onClick={() => setReason(null)}>{lang === 'ta' ? 'இப்போது வேண்டாம்' : 'Not now'}</Button></div>
  </aside>;
}