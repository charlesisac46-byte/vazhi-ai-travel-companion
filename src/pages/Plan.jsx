import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { useLanguage } from '@/lib/LanguageContext';
import { useOnlineStatus } from '@/hooks/use-online';
import { useAuth } from '@/lib/AuthContext';
import { cachePlans, cachePlan, getOfflinePlans, getOfflinePlan, removeOfflinePlan } from '@/lib/planOffline';
import OfflineBadge from '@/components/plan/OfflineBadge';
import { useLocalizedPlans } from '@/lib/localizePlan';
import { PLAN_TEMPLATES } from '@/lib/planTemplates';
import { toast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import EmptyState from '@/components/EmptyState';
import PullToRefresh from '@/components/PullToRefresh';
import AppHeader from '@/components/AppHeader';
import { MapPinned, Loader2, Wallet, Users, CalendarDays, Sparkles, Trash2, Heart, UsersRound, User, Compass } from 'lucide-react';

const RELATIONSHIPS = [
  { key: 'solo', en: 'Solo', ta: 'தனியாக', icon: User },
  { key: 'couple', en: 'Couple', ta: 'ஜோடி', icon: Heart },
  { key: 'family', en: 'Family', ta: 'குடும்பம்', icon: Users },
  { key: 'friends', en: 'Friends', ta: 'நண்பர்கள்', icon: UsersRound },
  { key: 'tourist', en: 'Tourist', ta: 'சுற்றுலாப் பயணி', icon: Compass }
];

const INTERESTS = [
  { en: 'Beaches', ta: 'கடற்கரைகள்' },
  { en: 'Temples', ta: 'கோயில்கள்' },
  { en: 'Food', ta: 'உணவு' },
  { en: 'Shopping', ta: 'வாங்குதல்' },
  { en: 'Nature', ta: 'இயற்கை' },
  { en: 'Heritage', ta: 'பாரம்பரியம்' },
  { en: 'Markets', ta: 'சந்தைகள்' },
  { en: 'Museums', ta: 'அருங்காட்சியகம்' }
];

export default function Plan() {
  const { lang } = useLanguage();
  const { user, isGuest } = useAuth();
  const ownerId = user?.id || (isGuest ? 'guest-device' : undefined);
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [plans, setPlans] = useState(null);
  const [budget, setBudget] = useState(2000);
  const [groupSize, setGroupSize] = useState(2);
  const [tripLength, setTripLength] = useState(2);
  const [interests, setInterests] = useState([]);
  const [relationship, setRelationship] = useState('solo');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const { plans: localizedPlans, loading: translating } = useLocalizedPlans(plans, lang, 'title', isOnline, ownerId);

  const loadPlans = async () => {
    const cached = getOfflinePlans(ownerId);
    if (!isOnline) { setPlans(cached); return; }
    if (cached.length) setPlans(cached);
    try {
      const data = [];
      const pageSize = 100;
      let batch;
      do {
        batch = await base44.entities.Plan.list('-created_date', pageSize, data.length);
        data.push(...batch);
      } while (batch.length === pageSize);
      setPlans(data);
      cachePlans(ownerId, data);
    } catch {
      setPlans(cached);
    }
  };

  useEffect(() => { loadPlans(); window.addEventListener('vazhi-plans-moved', loadPlans); return () => window.removeEventListener('vazhi-plans-moved', loadPlans); }, [ownerId, isOnline]);

  const toggleInterest = (i) => {
    setInterests((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]);
  };

  const showOfflineToast = () => {
    toast({
      variant: 'destructive',
      title: lang === 'ta' ? 'இணையம் இல்லை' : 'You are offline',
      description: lang === 'ta' ? 'இதற்கு இணைய இணைப்பு தேவை.' : 'This needs an internet connection.'
    });
  };

  const generateAndSavePlan = async ({ budget, groupSize, tripLength, relationship, interests, fallbackTitle }) => {
    if (!isOnline) {
      showOfflineToast();
      return;
    }
    setError('');
    setGenerating(true);
    let tempId = null;
    try {
      const res = await base44.functions.invoke('generatePlan', {
        budget: Number(budget), groupSize: Number(groupSize), tripLength: Number(tripLength),
        interests, relationship, language: lang
      });
      if (res.data?.error) { setError(res.data.error); return; }
      const p = res.data && res.data.plan;
      if (!p) throw new Error('No plan returned');

      tempId = 'temp-' + Date.now();
      const tempPlan = {
        id: tempId,
        title: p.title || fallbackTitle,
        language: lang,
        budget: Number(budget),
        groupSize: Number(groupSize),
        tripLength: Number(tripLength),
        relationship,
        interests,
        summary: p.summary || '',
        totalEstimatedCost: p.totalEstimatedCost || 0,
        itinerary: p.days || [],
        ...(p.translations ? { translations: p.translations } : {}),
        status: 'active',
        created_date: new Date().toISOString()
      };
      setPlans((prev) => [tempPlan, ...(prev || [])]);

      const created = await base44.entities.Plan.create({
        title: tempPlan.title,
        language: lang,
        budget: tempPlan.budget,
        groupSize: tempPlan.groupSize,
        tripLength: tempPlan.tripLength,
        relationship,
        interests,
        summary: tempPlan.summary,
        totalEstimatedCost: tempPlan.totalEstimatedCost,
        itinerary: tempPlan.itinerary,
        ...(tempPlan.translations ? { translations: tempPlan.translations } : {}),
        status: 'active'
      });
      const complete = { ...tempPlan, ...created, itinerary: created.itinerary?.length ? created.itinerary : tempPlan.itinerary };
      setPlans((prev) => {
        const next = (prev || []).map(pl => pl.id === tempId ? complete : pl);
        cachePlans(ownerId, next);
        return next;
      });
      cachePlan(ownerId, complete);
      navigate('/plan/' + created.id);
    } catch (err) {
      if (tempId) setPlans((prev) => (prev || []).filter((pl) => pl.id !== tempId));
      setError(lang === 'ta' ? 'திட்டத்தை உருவாக்க முடியவில்லை' : err.message || 'Could not generate plan');
      toast({
        variant: 'destructive',
        title: lang === 'ta' ? 'திட்டம் உருவாக்க முடியவில்லை' : 'Could not create plan',
        description: lang === 'ta' ? 'மீண்டும் முயற்சிக்கவும்.' : 'Please try again.'
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await generateAndSavePlan({
      budget, groupSize, tripLength, relationship, interests,
      fallbackTitle: lang === 'ta' ? 'சென்னைப் பயணம்' : 'Chennai Trip'
    });
  };

  const handleTemplateSelect = async (tpl) => {
    await generateAndSavePlan({
      budget: tpl.budget,
      groupSize: tpl.groupSize,
      tripLength: tpl.tripLength,
      relationship: tpl.relationship,
      interests: tpl.interests || [],
      fallbackTitle: lang === 'ta' ? tpl.ta : tpl.en
    });
  };

  const handleDelete = async (id) => {
    const prevPlans = plans;
    setPlans((p) => (p || []).filter((x) => x.id !== id));
    try {
      await base44.entities.Plan.delete(id);
      removeOfflinePlan(ownerId, id);
      cachePlans(ownerId, (prevPlans || []).filter(x => x.id !== id));
    } catch (e) {
      setPlans(prevPlans);
    }
  };

  return (
    <PullToRefresh onRefresh={loadPlans}>
      <div className="mx-auto max-w-3xl px-5 py-6">
        <div style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <AppHeader title={lang === 'ta' ? 'உங்கள் திட்டம்' : 'Plan your trip'} />
        </div>

        {/* Quick-start templates */}
        <div className="mt-6">
          <h2 className="text-lg font-bold font-heading mb-3">{lang === 'ta' ? 'விரைவு தொடக்கம்' : 'Quick start'}</h2>
          <div className="flex gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar pb-1 snap-x snap-proximity scroll-px-5">
            {PLAN_TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => handleTemplateSelect(tpl)}
                  disabled={generating}
                  className="shrink-0 w-40 text-left whitespace-normal break-words bg-card rounded-2xl border-2 border-border hover:border-accent transition-colors p-4 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none snap-start"
                >
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent/15 text-accent">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="font-bold font-heading mt-2.5 text-sm whitespace-normal break-words">{lang === 'ta' ? tpl.ta : tpl.en}</h3>
                  <p className="text-sm text-muted-foreground mt-1">₹{tpl.budget} · {tpl.groupSize} {lang === 'ta' ? 'பேர்' : 'people'}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Create form */}
        <form onSubmit={handleCreate} className="mt-6 bg-card rounded-2xl border border-border p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="budget" className="flex items-center gap-1.5"><Wallet className="w-4 h-4" /> {lang === 'ta' ? 'பட்ஜெட் (₹)' : 'Budget (₹)'}</Label>
              <Input id="budget" type="number" min="100" step="100" value={budget} onChange={(e) => setBudget(e.target.value)} className="h-12 mt-1.5" required />
            </div>
            <div>
              <Label htmlFor="group" className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {lang === 'ta' ? 'குழு அளவு' : 'Group size'}</Label>
              <Input id="group" type="number" min="1" value={groupSize} onChange={(e) => setGroupSize(e.target.value)} className="h-12 mt-1.5" required />
            </div>
            <div>
              <Label htmlFor="days" className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" /> {lang === 'ta' ? 'நாட்கள்' : 'Days'}</Label>
              <Input id="days" type="number" min="1" max="7" value={tripLength} onChange={(e) => setTripLength(e.target.value)} className="h-12 mt-1.5" required />
            </div>
          </div>

          <div>
            <Label>{lang === 'ta' ? 'யாருக்காக?' : 'Who is this trip for?'}</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {RELATIONSHIPS.map((r) => {
                const active = relationship === r.key;
                const Icon = r.icon;
                return (
                  <button
                    type="button"
                    key={r.key}
                    onClick={() => setRelationship(r.key)}
                    aria-pressed={active}
                    className={'inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ' + (active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:border-primary')}
                  >
                    <Icon className="w-4 h-4" /> {lang === 'ta' ? r.ta : r.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label>{lang === 'ta' ? 'விருப்பங்கள்' : 'Interests'} <span className="text-muted-foreground font-normal">({lang === 'ta' ? 'விருப்பப்பட்டது' : 'optional'})</span></Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {INTERESTS.map((i) => {
                const active = interests.includes(i.en);
                return (
                  <button
                    type="button"
                    key={i.en}
                    onClick={() => toggleInterest(i.en)}
                    className={'min-h-[44px] px-3 py-2 rounded-full text-sm font-semibold border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ' + (active ? 'bg-accent text-white border-accent' : 'bg-card text-foreground border-border hover:border-accent')}
                  >
                    {lang === 'ta' ? i.ta : i.en}
                  </button>
                );
              })}
            </div>
          </div>

          {error && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>}

          <Button type="submit" disabled={generating} className="w-full h-auto min-h-[56px] py-3 whitespace-normal text-center leading-snug text-base font-bold bg-accent hover:bg-accent/90 text-white [&_svg]:shrink-0">
            {generating ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> {lang === 'ta' ? 'திட்டம் உருவாக்குகிறது...' : 'Creating your plan...'}</> : <><Sparkles className="w-5 h-5 mr-2" /> {lang === 'ta' ? 'திட்டம் உருவாக்கு' : 'Create plan'}</>}
          </Button>
        </form>

        {/* Saved plans */}
        <h2 className="text-xl font-bold font-heading mt-8 mb-3">{lang === 'ta' ? 'சேமித்த திட்டங்கள்' : 'Saved plans'}</h2>
        {plans === null ? (
          <div className="h-32 rounded-2xl bg-muted animate-pulse" />
        ) : plans.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border">
            <EmptyState
              icon={MapPinned}
              title={lang === 'ta' ? 'திட்டங்கள் இல்லை' : 'No plans yet'}

              message={lang === 'ta' ? 'மேலே உள்ள படிவத்தை நிரப்பி உங்கள் முதல் திட்டத்தை உருவாக்குங்கள்.' : 'Fill the form above to generate your first Chennai itinerary.'}
            />
          </div>
        ) : (
          <div className="space-y-3">
            {localizedPlans.map((p) => (
              <div key={p.id} className="bg-card rounded-2xl border border-border p-4 flex items-center justify-between gap-3 min-w-0">
                <Link to={'/plan/' + p.id} className="flex-1 min-w-0 min-h-[44px] text-left">
                  {translating && p.language !== lang ? <div role="status" className="h-5 w-36 bg-muted animate-pulse rounded" /> : <h3 className="font-bold font-heading break-words">{p.title}</h3>}
                  {getOfflinePlan(ownerId, p.id) && <span className="inline-block mt-1"><OfflineBadge lang={lang} /></span>}
                  <div className="flex flex-wrap gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Wallet className="w-3.5 h-3.5" /> ₹{p.budget}</span>
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {p.groupSize}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> {p.tripLength} {lang === 'ta' ? 'நாட்கள்' : 'days'}</span>
                  </div>
                </Link>
                <button onClick={() => handleDelete(p.id)} className="min-h-[44px] min-w-[44px] p-2 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={lang === 'ta' ? 'திட்டத்தை நீக்கு' : 'Delete plan'}>
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}