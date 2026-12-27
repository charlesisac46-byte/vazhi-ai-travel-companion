import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/lib/LanguageContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { guestRows, moveGuestPlans } from '@/lib/guestStore';
import { Button } from '@/components/ui/button';
export default function GuestPlanMoveCard() {
  const { user, isGuest } = useAuth(), { lang } = useLanguage(), navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (isGuest || !user || dismissed || !guestRows('Plan').length) return null;
  const move = async () => {
    setBusy(true); setError('');
    try { await moveGuestPlans(base44, user.id); setDismissed(true); window.dispatchEvent(new Event('vazhi-plans-moved')); navigate('/plan'); }
    catch { setError(lang === 'ta' ? 'சில திட்டங்களை நகர்த்த முடியவில்லை. சாதனத்தில் உள்ளவை பாதுகாப்பாக உள்ளன. மீண்டும் முயற்சிக்கவும்.' : 'Some plans could not be moved. Your remaining device plans are safe. Please try again.'); }
    finally { setBusy(false); }
  };
  return <aside role="status" className="fixed z-[60] top-4 inset-x-4 mx-auto max-w-sm rounded-2xl border border-border bg-card text-card-foreground p-4 shadow-lg">
    <p className="text-sm font-semibold">{lang === 'ta' ? 'இந்தச் சாதனத்தில் உள்ள விருந்தினர் திட்டங்களை உங்கள் கணக்கிற்கு நகர்த்தவா?' : 'Move this device’s guest plans into your account?'}</p>
    {error && <p className="text-sm text-destructive mt-2">{error}</p>}
    <div className="flex flex-wrap gap-2 mt-3"><Button className="min-h-[44px] whitespace-normal" onClick={move} disabled={busy}>{busy ? (lang === 'ta' ? 'நகர்த்துகிறது…' : 'Moving…') : (lang === 'ta' ? 'திட்டங்களை நகர்த்து' : 'Move plans')}</Button><Button variant="outline" className="min-h-[44px]" onClick={() => setDismissed(true)} disabled={busy}>{lang === 'ta' ? 'இப்போது வேண்டாம்' : 'Not now'}</Button></div>
  </aside>;
}