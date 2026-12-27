import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { useLanguage } from '@/lib/LanguageContext';
import BackHeader from '@/components/BackHeader';
import LanguageToggle from '@/components/LanguageToggle';
import ItineraryView from '@/components/plan/ItineraryView';
import TouristItinerary from '@/components/plan/TouristItinerary';
import { getOfflinePlan, cachePlan } from '@/lib/planOffline';
import OfflineBadge from '@/components/plan/OfflineBadge';
import { useLocalizedPlans } from '@/lib/localizePlan';
import { useOnlineStatus } from '@/hooks/use-online';
import { useAuth } from '@/lib/AuthContext';
import { Wallet, Users, CalendarDays } from 'lucide-react';

export default function PlanDetail() {
  const { id } = useParams();
  const { lang } = useLanguage();
  const { user, isGuest } = useAuth();
  const ownerId = user?.id || (isGuest ? 'guest-device' : undefined);
  const isOnline = useOnlineStatus();
  const [plan, setPlan] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const { plans: localized, loading: translating } = useLocalizedPlans(plan ? [plan] : [], lang, 'full', isOnline, ownerId);
  const shownPlan = localized[0];

  useEffect(() => {
    setPlan(null);
    setNotFound(false);
    const cached = getOfflinePlan(ownerId, id);
    if (cached) setPlan(cached);
    if (!isOnline) { if (!cached) setNotFound(true); return; }
    base44.entities.Plan.get(id)
      .then((p) => { setPlan(p); cachePlan(ownerId, p); })
      .catch(() => { if (!cached) setNotFound(true); });
  }, [id, isOnline, ownerId]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-6">
        <div className="flex justify-end mb-3"><LanguageToggle compact /></div><BackHeader title={lang === 'ta' ? 'திட்டம் இல்லை' : 'Plan not found'} to="/plan" />
        {!isOnline && <p className="mt-4 text-sm text-muted-foreground">{lang === 'ta' ? 'இந்தத் திட்டம் இணையமின்றி சேமிக்கப்படவில்லை. இணையம் கிடைத்ததும் மீண்டும் முயற்சிக்கவும்.' : 'This plan was not saved on this device. Try again when you are online.'}</p>}
      </div>
    );
  }

  if (!plan || translating) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-6">
        <div className="flex justify-end mb-3"><LanguageToggle compact /></div><div role="status" className="h-64 rounded-2xl bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="flex justify-end mb-3"><LanguageToggle compact /></div><BackHeader title={shownPlan.title} to="/plan" />
      {getOfflinePlan(ownerId, plan.id) && <div className="mt-3"><OfflineBadge lang={lang} /></div>}
      <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1"><Wallet className="w-4 h-4" /> ₹{plan.budget}</span>
        <span className="inline-flex items-center gap-1"><Users className="w-4 h-4" /> {plan.groupSize}</span>
        <span className="inline-flex items-center gap-1"><CalendarDays className="w-4 h-4" /> {plan.tripLength} {(lang === 'ta' ? 'நாட்கள்' : 'days')}</span>
      </div>
      <div className="mt-5">
        {plan.relationship === 'tourist' ? <TouristItinerary plan={shownPlan} /> : <ItineraryView plan={shownPlan} />}
      </div>
    </div>
  );
}