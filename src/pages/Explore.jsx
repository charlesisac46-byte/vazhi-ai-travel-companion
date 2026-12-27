import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { useLanguage } from '@/lib/LanguageContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { getLiveCrowdLevel } from '@/lib/crowd';
import { useOnlineStatus } from '@/hooks/use-online';
import { forgetPlanTranslations } from '@/lib/localizePlan';
import { useAuth } from '@/lib/AuthContext';
import { cachePlan } from '@/lib/planOffline';
import { saveCache, loadCache } from '@/lib/offlineCache';
import EmptyState from '@/components/EmptyState';
import PlaceDetail from '@/components/PlaceDetail';
import PlaceImage from '@/components/PlaceImage';
import AccessibilityBadge from '@/components/AccessibilityBadge';
import PullToRefresh from '@/components/PullToRefresh';
import AppHeader from '@/components/AppHeader';
import { toast } from '@/components/ui/use-toast';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Compass, Search, Sparkles, MapPin, ChevronRight, Radio } from 'lucide-react';

const CATEGORIES = [
  { key: 'all', en: 'All', ta: 'அனைத்தும்' },
  { key: 'beach', en: 'Beaches', ta: 'கடற்கரை' },
  { key: 'temple', en: 'Temples', ta: 'கோயில்' },
  { key: 'park', en: 'Parks', ta: 'பூங்கா' },
  { key: 'nature', en: 'Nature', ta: 'இயற்கை' },
  { key: 'museum', en: 'Museums', ta: 'அருங்காட்சியகம்' },
  { key: 'market', en: 'Markets', ta: 'சந்தை' },
  { key: 'food', en: 'Food', ta: 'உணவு' },
  { key: 'heritage', en: 'Heritage', ta: 'பாரம்பரியம்' }
];

export const CROWD = {
  low: { en: 'Low crowd', ta: 'குறைந்த கூட்டம்', color: 'bg-primary text-white' },
  medium: { en: 'Medium', ta: 'நடுத்தரம்', color: 'bg-accent text-white' },
  high: { en: 'Crowded', ta: 'அதிக கூட்டம்', color: 'bg-foreground text-background' }
};

const PAGE_SIZE = 9;

export default function Explore() {
  const { lang } = useLanguage();
  const isMobile = useIsMobile();
  const isOnline = useOnlineStatus();
  const { user, isGuest } = useAuth();
  const ownerId = user?.id || (isGuest ? 'guest-device' : undefined);
  const [search, setSearch] = useSearchParams();
  const [places, setPlaces] = useState(null);
  const [active, setActive] = useState(null);
  const [query, setQuery] = useState('');
  const [plans, setPlans] = useState([]);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [liveCrowd, setLiveCrowd] = useState({});
  const fetchedIds = useRef(new Set());

  const filter = search.get('filter') || 'all';
  const category = search.get('cat') || 'all';
  const accessible = search.get('accessible') === 'true';
  const changeSearch = (changes) => setSearch(previous => {
    const next = new URLSearchParams(previous);
    Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    return next;
  });

  const loadPlaces = () => base44.entities.Place.list()
    .then((data) => { setPlaces(data); saveCache('places', data); })
    .catch(() => setPlaces(loadCache('places') || []));

  useEffect(() => {
    loadPlaces();
    base44.entities.Plan.list('-created_date', 20).then(setPlans).catch(() => {});
  }, []);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [category, filter, query, accessible]);
  useEffect(() => base44.entities.Place.subscribe(() => loadPlaces()), []);
  useEffect(() => { fetchedIds.current.clear(); setLiveCrowd({}); }, [lang]);

  const hiddenGems = useMemo(() => (places || []).filter((p) => p.lesserKnown).slice(0, 10), [places]);

  const filtered = useMemo(() => {
    if (!places) return null;
    let list = places;
    if (category !== 'all') list = list.filter((p) => p.category === category);
    if (filter === 'lesserKnown') list = list.filter((p) => p.lesserKnown);
    if (accessible) list = list.filter((p) => ['yes', 'partial'].includes(p.wheelchairAccess));
    if (query) {
      const q = query.toLowerCase();
      list = list.filter((p) => [p.name,p.nameTamil,p.area,p.areaTamil].some(value=>(value||'').toLowerCase().includes(q)));
    }
    return list;
  }, [places, category, filter, query, accessible]);

  // Fetch real-time crowd levels (via AI + live web search) for whatever is currently visible.
  useEffect(() => {
    if (!isOnline) return;
    const visible = [...hiddenGems, ...(filtered || []).slice(0, visibleCount)];
    const unique = [];
    const seen = new Set();
    for (const p of visible) {
      if (!p || seen.has(p.id) || fetchedIds.current.has(p.id)) continue;
      seen.add(p.id);
      unique.push(p);
    }
    if (!unique.length) return;
    unique.forEach((p) => fetchedIds.current.add(p.id));
    base44.functions.invoke('getLiveCrowd', {
      language: lang,
      places: unique.slice(0, 20).map((p) => ({ id: p.id, name: p.name, area: p.area, category: p.category }))
    }).then((res) => {
      const results = (res.data && res.data.results) || [];
      if (!results.length) return;
      setLiveCrowd((prev) => {
        const next = { ...prev };
        for (const r of results) next[r.id] = { level: r.level, reason: r.reason };
        return next;
      });
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hiddenGems, filtered, visibleCount, isOnline, lang]);

  const openPlace = (p) => { setActive(p); setAdded(false); };
  const closePlace = () => setActive(null);

  const addToPlan = async (planId) => {
    if (!active || !planId) return;
    if (!isOnline) {
      toast({
        variant: 'destructive',
        title: lang === 'ta' ? 'இணையம் இல்லை' : 'You are offline',
        description: lang === 'ta' ? 'இதற்கு இணைய இணைப்பு தேவை.' : 'This needs an internet connection.'
      });
      return;
    }
    setAdding(true);
    try {
      const plan = plans.find((p) => p.id === planId);
      const itinerary = Array.isArray(plan.itinerary) ? plan.itinerary : [];
      const lastDay = itinerary[itinerary.length - 1] || { day: 1, stops: [] };
      const newStop = {
        name: plan.language === 'ta' ? active.nameTamil : active.name,
        description: plan.language === 'ta' ? active.descriptionTamil : active.description,
        estimatedCost: active.typicalCost || 0,
        duration: plan.language === 'ta' ? '1-2 மணி' : '1-2 hrs',
        area: plan.language === 'ta' ? active.areaTamil : active.area
      };
      const updatedLast = { ...lastDay, stops: [...(lastDay.stops || []), newStop] };
      const newItinerary = itinerary.length ? [...itinerary.slice(0, -1), updatedLast] : [{ day: 1, stops: [newStop] }];
      setAdded(true);
      await base44.entities.Plan.update(planId, { itinerary: newItinerary, translations: {} });
      forgetPlanTranslations(ownerId, planId);
      cachePlan(ownerId, { ...plan, itinerary: newItinerary, translations: {} });
      setPlans(previous => previous.map(p => p.id === planId ? { ...p, itinerary: newItinerary, translations: {} } : p));
    } catch (e) {
      setAdded(false);
      toast({
        variant: 'destructive',
        title: lang === 'ta' ? 'திட்டத்தில் சேர்க்க முடியவில்லை' : 'Could not add to plan',
        description: lang === 'ta' ? 'மீண்டும் முயற்சிக்கவும்.' : 'Please try again.'
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <PullToRefresh onRefresh={loadPlaces}>
    <div className="mx-auto max-w-5xl px-5 py-6">
      <div style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <AppHeader title={lang === 'ta' ? 'ஆராயுங்கள்' : 'Explore Chennai'} />
      </div>
      <p className="text-muted-foreground mt-2">{lang === 'ta' ? 'கூட்டம் குறைந்த, குறைவாக அறியப்பட்ட இடங்களை கண்டறியுங்கள்.' : 'Discover less-crowded, lesser-known spots.'}</p>

      {/* Search */}
      <div className="relative mt-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'ta' ? 'இடம் தேடுங்கள்...' : 'Search places...'}
          className="w-full h-12 pl-11 pr-4 rounded-full bg-card border border-border text-base"
        />
      </div>

      {/* Hidden gems horizontal row */}
      {hiddenGems.length > 0 && filter !== 'lesserKnown' && category === 'all' && !accessible && !query && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h2 className="font-bold font-heading flex items-center gap-2 min-w-0 whitespace-normal break-words"><Sparkles className="w-4 h-4 text-accent" /> {lang === 'ta' ? 'மறைக்கப்பட்ட இடங்கள்' : 'Hidden gems near you'}</h2>
            <button onClick={() => setSearch({ filter: 'lesserKnown' })} className="text-sm font-semibold text-accent inline-flex min-h-[44px] items-center whitespace-normal text-right break-words focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none rounded-md">
              {lang === 'ta' ? 'அனைத்தும்' : 'View all'} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar mt-3 pb-1 -mx-5 px-5 snap-x snap-proximity scroll-px-5">
            {hiddenGems.map((p) => {
              const live = liveCrowd[p.id];
              const crowd = CROWD[live ? live.level : getLiveCrowdLevel(p)] || CROWD.medium;
              return (
                <button key={p.id} onClick={() => openPlace(p)} className="text-left shrink-0 w-40 bg-card rounded-2xl border border-border overflow-hidden hover:shadow-md transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none snap-start">
                  <div className="relative h-24 bg-muted">
                    <PlaceImage place={p} className="w-full h-full" />
                    <span className={'absolute top-1.5 right-1.5 inline-flex items-center gap-1 text-sm font-semibold px-1.5 py-0.5 rounded-full ' + crowd.color}>
                      {live && <Radio className="w-3 h-3" />}
                      {lang === 'ta' ? crowd.ta : crowd.en}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <h3 className="font-bold font-heading text-sm whitespace-normal break-words">{lang === 'ta' && p.nameTamil ? p.nameTamil : p.name}</h3>
                    <p className="inline-flex items-center gap-1 text-sm text-muted-foreground mt-0.5"><MapPin className="w-3 h-3" /> {lang === 'ta' ? p.areaTamil : p.area}</p>
                      <div className="mt-2"><AccessibilityBadge place={p} /></div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar mt-5 pb-1 snap-x snap-proximity scroll-px-5">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => changeSearch({ cat: c.key === 'all' ? null : c.key })}
            className={'shrink-0 px-4 py-2.5 min-h-[44px] flex items-center rounded-full text-sm font-semibold border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ' + (category === c.key ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary')}
          >
            {lang === 'ta' ? c.ta : c.en}
          </button>
        ))}
        <button type="button" aria-pressed={accessible} onClick={() => changeSearch({ accessible: accessible ? null : 'true' })} className={'shrink-0 px-4 py-2.5 min-h-[44px] flex items-center rounded-full text-sm font-semibold border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ' + (accessible ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary')}>
          {lang === 'ta' ? 'அணுகக்கூடியவை' : 'Accessible'}
        </button>
      </div>

      <button
        onClick={() => changeSearch({ filter: filter === 'lesserKnown' ? null : 'lesserKnown' })}
        className={'mt-3 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-semibold border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ' + (filter === 'lesserKnown' ? 'bg-accent text-white border-accent' : 'bg-secondary border-transparent text-secondary-foreground')}
      >
        <Sparkles className="w-4 h-4" /> {lang === 'ta' ? 'குறைவாக அறியப்பட்ட இடங்கள்' : 'Lesser-known only'}
      </button>

      {/* Grid */}
      <div className="mt-5">
        {filtered === null ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-52 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border">
            <EmptyState
              icon={Compass}
              title={accessible ? (lang === 'ta' ? 'அணுகக்கூடிய இடங்கள் இல்லை.' : 'No accessible places found.') : (lang === 'ta' ? 'இடங்கள் இல்லை' : 'No places found')}
              message={accessible ? (lang === 'ta' ? 'ஒரு வடிகட்டியை நீக்கிப் பாருங்கள்' : 'Try removing a filter') : (lang === 'ta' ? 'வேறு வகை அல்லது தேடல் முயற்சிக்கவும்.' : 'Try a different category or search.')}
              action={accessible ? <button type="button" onClick={() => changeSearch({ accessible: null })} className="min-h-[44px] px-4 py-2 rounded-full bg-primary text-primary-foreground whitespace-normal">{lang === 'ta' ? 'அணுகல் வடிகட்டியை நீக்கு' : 'Turn off Accessible'}</button> : null}
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.slice(0, visibleCount).map((p) => {
                const live = liveCrowd[p.id];
                const crowd = CROWD[live ? live.level : getLiveCrowdLevel(p)] || CROWD.medium;
                return (
                  <button key={p.id} onClick={() => openPlace(p)} className="text-left bg-card rounded-2xl border border-border overflow-hidden hover:shadow-md transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none">
                    <div className="relative h-36 bg-muted">
                      <PlaceImage place={p} className="w-full h-full" />
                      {p.lesserKnown && (
                        <span className="absolute top-2 left-2 bg-accent text-white text-sm font-bold px-2 py-1 rounded-full inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> {lang === 'ta' ? 'மறைக்கப்பட்ட' : 'Hidden'}
                        </span>
                      )}
                      <span className={'absolute top-2 right-2 inline-flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full ' + crowd.color}>
                        {live && <Radio className="w-3 h-3" />}
                        {lang === 'ta' ? crowd.ta : crowd.en}
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold font-heading whitespace-normal break-words">{lang === 'ta' && p.nameTamil ? p.nameTamil : p.name}</h3>
                      <p className="inline-flex items-center gap-1 text-sm text-muted-foreground mt-1 break-words"><MapPin className="w-3 h-3" /> {lang === 'ta' ? p.areaTamil : p.area}</p>
                      <div className="mt-2"><AccessibilityBadge place={p} /></div>
                    </div>
                  </button>
                );
              })}
            </div>
            {visibleCount < filtered.length && (
              <div className="flex justify-center mt-5">
                <button
                  onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
                  className="px-6 py-3 rounded-full bg-secondary text-secondary-foreground font-semibold text-sm hover:bg-secondary/70 transition-colors"
                >
                  {lang === 'ta' ? 'மேலும் காட்டு' : 'Show more'} ({filtered.length - visibleCount})
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail panel */}
      {active && isMobile ? (
        <Drawer open={!!active} onOpenChange={(o) => !o && closePlace()}>
          <DrawerContent className="max-h-[92vh] overflow-hidden">
            <DrawerHeader className="text-left p-0 min-h-0 overflow-y-auto">
              <DrawerTitle className="sr-only">{lang === 'ta' ? active.nameTamil : active.name}</DrawerTitle>
              <PlaceDetail place={active} plans={plans} addToPlan={addToPlan} adding={adding} added={added} liveCrowd={liveCrowd[active.id]} />
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      ) : null}
      {active && !isMobile ? (
        <Sheet open={!!active} onOpenChange={(o) => !o && closePlace()}>
          <SheetContent className="overflow-y-auto max-w-md">
            <SheetHeader className="p-0 text-left">
              <SheetTitle className="sr-only">{lang === 'ta' ? active.nameTamil : active.name}</SheetTitle>
              <PlaceDetail place={active} plans={plans} addToPlan={addToPlan} adding={adding} added={added} liveCrowd={liveCrowd[active.id]} />
            </SheetHeader>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
    </PullToRefresh>
  );
}