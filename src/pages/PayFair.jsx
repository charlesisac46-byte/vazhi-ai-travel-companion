import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/lib/appClient';
import { useLanguage } from '@/lib/LanguageContext';
import { useOnlineStatus } from '@/hooks/use-online';
import { toast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { FARE_MODES } from '@/lib/fareModes';
import { getCachedFare, setCachedFare } from '@/lib/fareCache';
import roadFareResult from '@/components/payfair/roadFareResult';
import resolveRoadPlace from '@/components/payfair/resolveRoadPlace';
import LocationFields from '@/components/payfair/LocationFields';
import FareResultCard from '@/components/payfair/FareResultCard';
import AppHeader from '@/components/AppHeader';
import { IndianRupee, Bike, Car, Train, TrainFront, BusFront, Loader2 } from 'lucide-react';
import { starterBusResult } from '@/lib/busRoutes';
import BusRouteManager from '@/components/payfair/BusRouteManager';

const MODE_ICONS = { auto: Bike, cab: Car, metro: Train, train: TrainFront, bus: BusFront };

// Modes that need real coordinates for either end of the journey.
const NEEDS_COORDS = { metro: true, train: true };
// Metro / Suburban use a station picker: both ends must be chosen from the station list.
const isStationMode = (m) => m === 'metro' || m === 'train';

export default function PayFair() {
  const { lang } = useLanguage();
  const isOnline = useOnlineStatus();
  const [search, setSearch] = useSearchParams();
  const [mode, setMode] = useState(search.get('mode') || 'auto');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [coords, setCoords] = useState({ from: null, to: null });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [suggestionEpoch, setSuggestionEpoch] = useState(0);
  const fromRef = useRef(from); fromRef.current = from;
  const toRef = useRef(to); toRef.current = to;
  const coordsRef = useRef(coords); coordsRef.current = coords;
  useEffect(() => { base44.auth.me().then((u) => setIsAdmin(u?.role === 'admin')); }, []);

  useEffect(() => {
    if (search.get('mode')) setMode(search.get('mode'));
  }, [search]);

  useEffect(() => { setResult(null); setError(''); }, [lang]);

  const showOfflineToast = () => {
    toast({
      variant: 'destructive',
      title: lang === 'ta' ? 'இணையம் இல்லை' : 'You are offline',
      description: lang === 'ta' ? 'இதற்கு இணைய இணைப்பு தேவை.' : 'This needs an internet connection.'
    });
  };

  // Resolve a typed place to coordinates in memory via Nominatim (only when a
  // coordinate is actually needed, e.g. metro / suburban / road distance).
  const ensureCoord = resolveRoadPlace;

  const runEstimate = async (forceRefresh) => {
    const f = fromRef.current.trim();
    const t = toRef.current.trim();
    if (!f || !t || loading || refreshing) return;

    if (!isOnline) {
      if (mode === 'bus') {
        setError('');
        setResult(getCachedFare(mode, f, t, lang) || starterBusResult(f, t, lang) || { status: 'unavailable', summary: lang === 'ta' ? 'சேமிக்கப்பட்ட வழித்தடம் இல்லை.' : 'No saved bus route for these places.', note: lang === 'ta' ? 'இணையம் கிடைத்ததும் மீண்டும் முயற்சிக்கவும்.' : 'Try again when you are online.' });
      } else {
        setResult(null);
        setError('');
        showOfflineToast();
      }
      return;
    }
    setError('');

    if (!forceRefresh && mode !== 'auto' && mode !== 'cab') {
      const cached = getCachedFare(mode, f, t, lang);
      if (cached) { setResult(cached); return; }
    }

    setLoading(true);
    setRefreshing(forceRefresh);
    try {
      // AUTO / CAB — real road distance with a marked fallback; no persistent cache.
      if (mode === 'auto' || mode === 'cab') {
        let a = coordsRef.current.from;
        let b = coordsRef.current.to;
        setResolving(true);
        if (!a) a = await ensureCoord(f);
        if (!b) b = await ensureCoord(t);
        setResolving(false);
        if (!a || !b) {
          setResult(null);
          setError(lang === 'ta' ? 'இந்த இடங்களை ஒரு இருப்பிடத்திற்கு இணைக்க முடியவில்லை. விருப்பங்களில் ஒன்றைத் தேர்ந்தெடுக்கவும்.' : "Couldn't resolve those places. Pick one from the suggestions.");
          return;
        }
        const res = await roadFareResult(mode, a, b, lang);
        setResult(res);
        return;
      }

      // METRO / SUBURBAN — both ends must be stations picked from the list (never guessed from typed text).
      if (NEEDS_COORDS[mode]) {
        const a = coordsRef.current.from;
        const b = coordsRef.current.to;
        if (!a || !b) {
          setResult(null);
          setError(lang === 'ta' ? 'இரண்டு நிலையங்களையும் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.' : 'Please pick both stations from the list.');
          return;
        }
        if (a.lat === b.lat && a.lng === b.lng) {
          setResult(null);
          setError(lang === 'ta' ? 'புறப்படும் மற்றும் சேருமிட நிலையங்கள் வேறுபட வேண்டும்.' : 'From and To must be different stations.');
          return;
        }
        const res = await base44.functions.invoke('estimateFare', { mode, from: f, to: t, fromCoords: a, toCoords: b, language: lang });
        if (res.data && res.data.error) throw new Error(res.data.error);
        setResult(res.data);
        if (res.data?.status === 'ok') setCachedFare(mode, f, t, lang, res.data);
        return;
      }

      // BUS — unchanged backend flow.
      if (mode === 'bus') {
        // Coordinates stay in memory for this request only.
        setResolving(true);
        const a = coordsRef.current.from || await ensureCoord(f);
        const b = coordsRef.current.to || await ensureCoord(t);
        setResolving(false);
        const res = await base44.functions.invoke('estimateFare', { mode, from: f, to: t, language: lang, ...(a ? { fromCoords: a } : {}), ...(b ? { toCoords: b } : {}) });
        if (res.data && res.data.error) throw new Error(res.data.error);
        setResult(res.data);
        if (res.data?.status === 'ok') setCachedFare(mode, f, t, lang, res.data);
      }
    } catch (err) {
      if (mode === 'bus') {
        setResult(null);
        setError(lang === 'ta' ? 'பேருந்து சேவையை அடைய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.' : "We couldn't reach the bus service. Please try again.");
      } else {
        setResult(null);
        setError(err.message || (lang === 'ta' ? 'ஏதோ தவறு நடந்தது' : 'Something went wrong'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      setResolving(false);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); setSuggestionEpoch(value => value + 1); runEstimate(false); };
  const handleRefresh = () => runEstimate(true);

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <div style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <AppHeader title={lang === 'ta' ? 'நியாய கட்டணம்' : 'Pay Fair'} />
      </div>
      <p className="text-muted-foreground mt-2 text-sm">{mode === 'bus' ? (lang === 'ta' ? 'பேருந்து வழிகள், மாறும் இடங்கள் மற்றும் வெளியிடப்பட்ட கட்டண வரம்பைப் பார்க்கவும்.' : 'Find bus numbers, changes and published fare ranges.') : (lang === 'ta' ? 'நீங்கள் அதிகம் கட்டாமல் இருக்க சரியான கட்டண வரம்பு.' : "Know the fair price range so you don't get overcharged.")}</p>

      {/* Mode selector */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-5">
        {Object.values(FARE_MODES).map((f) => {
          const Icon = MODE_ICONS[f.key];
          const active = mode === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => { if (f.key !== mode && (isStationMode(f.key) || isStationMode(mode)) ) { setFrom(''); setTo(''); setCoords({ from: null, to: null }); } setMode(f.key); setSearch({ mode: f.key }); setResult(null); setError(''); }}
              className={'flex flex-col items-center justify-center gap-1 p-3 min-h-[44px] rounded-2xl border-2 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ' + (active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary')}
            >
              <Icon className="w-6 h-6" />
              <span className="text-sm font-bold text-center leading-tight whitespace-normal break-words">{lang === 'ta' ? f.nameTamil : f.name}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 bg-card rounded-2xl border border-border p-5">
        <LocationFields
          dismissKey={suggestionEpoch}
          lang={lang}
          from={from}
          to={to}
          coords={coords}
          stationMode={isStationMode(mode) ? mode : null}
          busMode={mode === 'bus'}
          setFrom={(v, coord) => { setFrom(v); setCoords((prev) => ({ ...prev, from: coord || null })); setResult(null); setError(''); }}
          setTo={(v, coord) => { setTo(v); setCoords((prev) => ({ ...prev, to: coord || null })); setResult(null); setError(''); }}
        />

        {error && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm mt-4">{error}</div>}

        <Button type="submit" disabled={loading || !from.trim() || !to.trim() || (isStationMode(mode) && (!coords.from || !coords.to))} className="w-full h-auto min-h-[56px] py-3 whitespace-normal text-center leading-snug text-base font-bold bg-accent hover:bg-accent/90 text-white mt-4 [&_svg]:shrink-0">
          {loading || resolving ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> {lang === 'ta' ? 'தேடுகிறது...' : 'Searching...'}</> : <><IndianRupee className="w-5 h-5 mr-2" /> {mode === 'bus' ? (lang === 'ta' ? 'பேருந்துகளும் கட்டணமும் காண்பி' : 'Show buses and fare') : (lang === 'ta' ? 'கட்டணம் காண்பி' : 'Show fair fare')}</>}
        </Button>
      </form>

      <FareResultCard result={result} lang={lang} onRefresh={handleRefresh} refreshing={refreshing} onAlternative={() => { setMode('auto'); setSearch({ mode: 'auto' }); setResult(null); setError(''); }} />
      {mode === 'bus' && isAdmin && <BusRouteManager lang={lang} />}
    </div>
  );
}