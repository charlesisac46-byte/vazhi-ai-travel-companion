import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { useLanguage } from '@/lib/LanguageContext';
import { useVoice } from '@/components/VoiceAssistant';
import LanguageToggle from '@/components/LanguageToggle';
import { useLocalizedPlans } from '@/lib/localizePlan';
import { useOnlineStatus } from '@/hooks/use-online';
import EmptyState from '@/components/EmptyState';
import PlaceImage from '@/components/PlaceImage';
import { MapPinned, IndianRupee, Compass, MessageCircle, Mic, ArrowRight, Wallet, Users, CalendarDays, MapPin, Settings as SettingsIcon } from 'lucide-react';

export default function Home() {
  const { lang } = useLanguage();
  const { openVoice } = useVoice();
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [user, setUser] = useState(null);
  const [spot, setSpot] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    base44.entities.Plan.list('-created_date', 5).then(setPlans).catch(() => setPlans([]));
    base44.entities.Place.filter({ lesserKnown: true }, 'name', 100).then(list => {
      if (!Array.isArray(list) || !list.length) return;
      const day = Math.floor(Date.now() / 86400000);
      setSpot(list[day % list.length]);
    }).catch(() => {});
  }, []);

  const { plans: localized, loading: translating } = useLocalizedPlans(plans, lang, 'title', useOnlineStatus(), user?.id);
  const activePlan = localized.length ? localized[0] : null;

  const greet = lang === 'ta' ? 'வணக்கம்! Vanakkam!' : 'Vanakkam! வணக்கம்!';
  const sub = lang === 'ta' ? 'சென்னையில் எங்கே சுற்றுகிறோம்?' : 'Where are we exploring in Chennai?';

  return (
    <div>
      {/* Arrival banner */}
      <header className="bg-primary text-primary-foreground px-5 pb-10 rounded-b-3xl" style={{ paddingTop: 'calc(2rem + env(safe-area-inset-top))' }}>
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-accent text-sm font-bold tracking-widest uppercase">VAZHI</span>
            <div className="flex items-center gap-2"><LanguageToggle compact /><Link to="/settings" aria-label={lang === 'ta' ? 'அமைப்புகள்' : 'Settings'} className="flex items-center justify-center w-11 h-11 rounded-full bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/15 transition-colors shrink-0"><SettingsIcon className="w-5 h-5" /></Link></div>
          </div>
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold leading-tight break-words" style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)' }}>
              {greet}
            </h1>
            <p className={'text-primary-foreground/90 text-base sm:text-lg mt-1 leading-snug' + (lang === 'ta' ? ' font-tamil' : '')}>{sub}</p>
            <p className={'text-primary-foreground/80 text-sm sm:text-base mt-0.5 leading-snug' + (lang === 'ta' ? '' : ' font-tamil')}>{lang === 'ta' ? 'Where are we exploring in Chennai?' : 'சென்னையில் எங்கே சுற்றுகிறோம்?'}</p>
          </div>
        </div>

        <button
          onClick={openVoice}
          className="mx-auto max-w-5xl mt-6 w-full flex items-center gap-3 bg-primary-foreground/10 hover:bg-primary-foreground/15 transition-colors rounded-2xl p-4 text-left"
        >
          <span className="flex items-center justify-center w-12 h-12 rounded-full bg-accent text-white shrink-0">
            <Mic className="w-6 h-6" />
          </span>
          <span>
            <span className="block font-semibold">{lang === 'ta' ? 'பேச தட்டவும்' : 'Tap to speak'}</span>
            <span className="block text-sm text-primary-foreground/80 font-tamil">{lang === 'ta' ? '"மெரினா கடற்கரைக்கு ஆட்டோ எவ்வளவு?"' : '"How much for auto to Marina Beach?"'}</span>
          </span>
        </button>
      </header>

      <div className="mx-auto max-w-5xl px-5 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Primary column */}
          <div className="lg:col-span-3 space-y-5">
            {/* Active plan hero */}
            {plans === null ? (
              <div className="h-40 rounded-2xl bg-muted animate-pulse" />
            ) : activePlan ? (
              <button
                onClick={() => navigate('/plan/' + activePlan.id)}
                className="w-full text-left bg-card rounded-2xl border-2 border-primary p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent uppercase">
                    <MapPinned className="w-4 h-4" /> {lang === 'ta' ? 'தற்போதைய திட்டம்' : 'Active plan'}
                  </span>
                  <ArrowRight className="w-5 h-5 text-primary" />
                </div>
                {translating ? <div role="status" className="h-6 w-3/4 mt-2 bg-muted animate-pulse rounded" /> : <h2 className="text-xl font-bold font-heading mt-2 break-words">{activePlan.title}</h2>}
                <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Wallet className="w-4 h-4" /> ₹{activePlan.budget || activePlan.totalEstimatedCost || 0}</span>
                  <span className="inline-flex items-center gap-1"><Users className="w-4 h-4" /> {activePlan.groupSize || 1}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="w-4 h-4" /> {activePlan.tripLength || (activePlan.itinerary?.length) || 1} {(lang === 'ta' ? 'நாட்கள்' : 'days')}</span>
                </div>
                {(() => {
                  const days = Array.isArray(activePlan.itinerary) ? activePlan.itinerary : [];
                  const stopCount = days.reduce((n, d) => n + (Array.isArray(d.stops) ? d.stops.length : 0), 0);
                  const first = days[0]?.stops?.[0]?.name;
                  if (!stopCount) return null;
                  return (
                    <p className="mt-3 text-sm text-muted-foreground break-words">
                      {lang === 'ta' ? stopCount + ' இடங்கள்' : stopCount + (stopCount === 1 ? ' stop' : ' stops')}
                      {first ? (lang === 'ta' ? ' · முதலில்: ' : ' · Starts at ') + first : ''}
                    </p>
                  );
                })()}
              </button>
            ) : (
              <div className="bg-card rounded-2xl border border-border p-5">
                <EmptyState
                  icon={MapPinned}
                  title={lang === 'ta' ? 'திட்டம் இல்லை' : 'No active trip'}
                  message={lang === 'ta' ? 'உங்கள் பட்ஜெட் அடிப்படையில் ஒரு சென்னை திட்டத்தை உருவாக்கலாம்.' : 'Create a Chennai itinerary based on your budget in a couple of taps.'}
                  action={
                    <Link to="/plan" className="inline-flex items-center gap-2 bg-accent text-white font-semibold px-5 py-3 rounded-full">
                      <MapPinned className="w-5 h-5" /> {lang === 'ta' ? 'திட்டம் தொடங்கு' : 'Start a plan'}
                    </Link>
                  }
                />
              </div>
            )}

            {/* Action launch tiles */}
            <div className="flex gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar -mx-5 px-5 snap-x snap-proximity scroll-px-5 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 sm:gap-4">
              <ActionTile to="/pay-fair" icon={IndianRupee} en="Estimate Fare" ta="கட்டணம் மதிப்பிடு" />
              <ActionTile to="/explore" icon={Compass} en="Discover Quiet Places" ta="அமைதியான இடங்கள்" />
              <ActionTile to="/plan" icon={MapPinned} en="Plan a Trip" ta="பயணம் திட்டமிடு" />
              <ActionTile to="/chat" icon={MessageCircle} en="Ask Vazhi" ta="வழியை கேள்" />
            </div>
          </div>

          {/* Secondary column */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-secondary rounded-2xl p-5">
              <h3 className="font-bold font-heading flex items-center gap-2"><Compass className="w-5 h-5 text-accent" /> {lang === 'ta' ? 'இன்றைய இடம்' : 'Spot of the day'}</h3>
              {spot ? (
                <div className="mt-3">
                  <PlaceImage place={spot} className="w-full h-28 rounded-xl object-cover" />
                  <p className={'font-semibold mt-2 break-words' + (lang === 'ta' ? ' font-tamil' : '')}>{lang === 'ta' ? (spot.nameTamil || spot.name) : spot.name}</p>
                  {(lang === 'ta' ? (spot.areaTamil || spot.area) : spot.area) ? <p className="text-sm text-muted-foreground">{lang === 'ta' ? (spot.areaTamil || spot.area) : spot.area}</p> : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">{lang === 'ta' ? 'கூட்டம் இல்லாத ஒரு மறைக்கப்பட்ட இடம்.' : 'A lesser-known, low-crowd gem.'}</p>
              )}
              <Link to="/explore?filter=lesserKnown" className="mt-3 inline-flex min-h-[44px] items-center gap-1 text-accent font-semibold text-sm">
                {lang === 'ta' ? 'ஆராயுங்கள்' : 'Explore'} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-card rounded-2xl border border-border p-5">
              <h3 className="font-bold font-heading flex items-center gap-2"><IndianRupee className="w-5 h-5 text-primary" /> {lang === 'ta' ? 'விரைவு கட்டணம்' : 'Quick fare check'}</h3>
              <div className="flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar mt-3 snap-x snap-proximity scroll-px-5 sm:grid sm:grid-cols-2 sm:overflow-visible">
                {[['auto', 'ஆட்டோ', 'Auto'], ['cab', 'கார்', 'Cab'], ['metro', 'மெட்ரோ', 'Metro'], ['train', 'ரயில்', 'Train']].map(([m, ta, en]) => (
                  <Link key={m} to={'/pay-fair?mode=' + m} className="shrink-0 flex items-center gap-2 p-3 rounded-xl bg-muted hover:bg-secondary transition-colors text-sm font-semibold">
                    <MapPin className="w-4 h-4 text-accent" />
                    <span>{lang === 'ta' ? ta : en}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionTile({ to, icon: Icon, en, ta }) {
  const { lang } = useLanguage();
  return (
    <Link to={to} className="shrink-0 w-40 sm:w-auto min-w-0 flex flex-col items-start gap-2 bg-card rounded-2xl border border-border p-4 hover:border-accent hover:shadow-sm transition-all snap-start">
      <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 text-primary">
        <Icon className="w-6 h-6" />
      </span>
      <span className={'font-bold font-heading whitespace-normal break-words' + (lang === 'ta' ? ' font-tamil' : '')}>{lang === 'ta' ? ta : en}</span>
    </Link>
  );
}