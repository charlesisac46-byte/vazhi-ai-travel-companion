import React from 'react';
import { CheckCircle2, Info, RefreshCw } from 'lucide-react';
import BusOptions from '@/components/payfair/BusOptions';

export default function FareResultCard({ result, lang, onRefresh, refreshing, onAlternative }) {
  if (!result) return null;
  if (result.status === 'no_service' || result.status === 'unavailable' || result.status === 'not_found' || result.status === 'nearby') return (
    <div role="status" className="mt-5 bg-secondary border border-border rounded-2xl p-5">
      <h2 className="text-base font-bold text-foreground">{result.status === 'not_found' ? (lang === 'ta' ? 'இடம் கிடைக்கவில்லை' : 'Place not found') : result.status === 'nearby' ? (lang === 'ta' ? 'அருகிலேயே' : 'Nearby places') : result.status === 'no_service' ? (lang === 'ta' ? 'இந்த வழியில் சேவை இல்லை' : 'No verified service for this route') : (lang === 'ta' ? 'சேவையை உறுதிப்படுத்த முடியவில்லை' : 'Service could not be verified')}</h2>
      <p className="text-sm text-foreground mt-2">{result.summary}</p>
      <p className="text-sm text-muted-foreground mt-2">{result.note}</p>
      {result.alternativeMode === 'auto' && <button type="button" onClick={onAlternative} className="mt-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground px-5 py-2 text-sm font-semibold">{lang === 'ta' ? 'ஆட்டோ கட்டணம் பார்க்கவும்' : 'Check auto fare'}</button>}
    </div>
  );
  const steps = Array.isArray(result.steps) ? result.steps : [];

  return (
    <div className="mt-5 bg-success/10 border-2 border-success/30 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-success font-bold text-sm min-w-0 break-words">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{result.busOptions ? (lang === 'ta' ? 'பேருந்து வழிகள் மற்றும் கட்டணம்' : 'Bus routes and fare') : result.estimateLabel ? (lang === 'ta' ? 'கட்டண மதிப்பீடு · நேரடி விலை அல்ல' : 'Fare estimate · not a live quote') : (lang === 'ta' ? 'கட்டண மதிப்பீடு' : 'Indicative fare')}</span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <RefreshCw className={'w-4 h-4' + (refreshing ? ' animate-spin' : '')} />
          {lang === 'ta' ? 'புதுப்பி' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-2 mt-2">
        <span className="text-4xl font-extrabold font-heading text-foreground">₹{result.totalLow}</span>
        <span className="text-xl font-bold text-muted-foreground mb-1 break-words">– ₹{result.totalHigh}</span>
      </div>
      {result.priceLabel && <p className="text-sm font-semibold text-foreground mt-1">{result.priceLabel}</p>}
      {result.typicalFare != null && <p className="text-sm text-foreground mt-2">{lang === 'ta' ? 'வழக்கமான கட்டணம்' : 'Typical fare'}: ₹{result.typicalFare}</p>}
      {result.approximate != null && <p className="text-sm text-muted-foreground mt-2">{result.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'} · {result.approximate ? (lang === 'ta' ? 'தோராயமான தூரம்' : 'Approximate distance') : (lang === 'ta' ? 'சாலை வழித் தூரம்' : 'Road distance')} · {result.minutes} {lang === 'ta' ? 'நிமிடம்' : 'min'}</p>}
      {result.officialMeterFare != null && <p className="text-sm font-semibold text-foreground mt-2">{lang === 'ta' ? 'அதிகாரப்பூர்வ மீட்டர் கட்டணம்' : 'Official meter fare'}: ₹{result.officialMeterFare}</p>}
      {result.summary && <p className="text-sm text-muted-foreground mt-1">{result.summary}</p>}
      {result.sourceUrl && <p className="text-sm text-muted-foreground mt-2">{lang === 'ta' ? 'கட்டண ஆதாரம்' : 'Fare source'}: <a href={result.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center underline text-primary break-all">{new URL(result.sourceUrl).hostname}</a>{result.sourceDate ? ` · ${result.sourceDate}` : ''}</p>}
      {result.verifiedSource && <p className="text-sm text-foreground">{lang === 'ta' ? 'வெளியிடப்பட்ட மீட்டர் விதி மட்டுமே உறுதி செய்யப்பட்டது; முழுக் கட்டண வரம்பு அல்ல.' : 'Only the published meter baseline is verified; the full range is a planning estimate.'}</p>}

      <BusOptions result={result} lang={lang} />
      {steps.length > 0 && (
        <div className="mt-4">
          <h3 className="font-bold font-heading text-sm">{lang === 'ta' ? 'எப்படி செல்வது' : 'How to go'}</h3>
          <ol className="mt-2 space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 bg-card rounded-xl p-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-sm">{s.title}</p>
                    <span className="text-sm font-bold text-accent shrink-0">
                      {(s.low || s.high) ? `₹${s.low} – ₹${s.high}` : (lang === 'ta' ? 'இலவசம்' : 'Free')}
                    </span>
                  </div>
                  {s.detail && <p className="text-sm text-muted-foreground mt-0.5">{s.detail}</p>}
                  {s.minutes != null && <p className="text-sm text-muted-foreground mt-0.5">{lang === 'ta' ? `~${s.minutes} நிமிடம்` : `~${s.minutes} min`}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.note && (
        <div className="mt-4 p-3 rounded-xl bg-card flex gap-2">
          <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground">{result.note}</p>
        </div>
      )}
    </div>
  );
}