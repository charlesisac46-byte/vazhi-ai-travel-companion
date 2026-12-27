import React from 'react';
import { MapPin, Clock, Wallet, CalendarDays } from 'lucide-react';
import { useLanguage } from '@/lib/LanguageContext';

export default function ItineraryView({ plan }) {
  const { lang } = useLanguage();
  const days = Array.isArray(plan.itinerary) ? plan.itinerary : [];
  return (
    <div className="space-y-6">
      {plan.summary && (
        <div className="bg-secondary rounded-2xl p-4">
          <p className="text-sm text-foreground leading-relaxed">{plan.summary}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary font-semibold">
          <Wallet className="w-4 h-4" /> ₹{plan.totalEstimatedCost || plan.budget || 0}
        </span>
        {plan.itinerary?.length > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent/15 text-accent font-semibold">
            <CalendarDays className="w-4 h-4" /> {plan.itinerary.length} {lang === 'ta' ? 'நாட்கள்' : 'days'}
          </span>
        )}
      </div>

      {days.map((day) => (
        <div key={day.day} className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-2">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-accent text-white font-bold text-sm">{day.day}</span>
            <h3 className="font-bold font-heading">{day.title || (lang === 'ta' ? `நாள் ${day.day}` : `Day ${day.day}`)}</h3>
          </div>
          <div className="divide-y divide-border">
            {(day.stops || []).map((stop, i) => (
              <div key={i} className="p-4 flex gap-3">
                <div className="flex flex-col items-center pt-1">
                  <span className="w-3 h-3 rounded-full bg-accent" />
                  {i < day.stops.length - 1 && <span className="w-0.5 flex-1 bg-border mt-1" />}
                </div>
                <div className="flex-1 min-w-0 pb-1 break-words">
                  <h4 className="font-bold font-heading">{stop.name}</h4>
                  {stop.area && <p className="inline-flex items-center gap-1 text-sm text-muted-foreground mt-0.5"><MapPin className="w-3 h-3" /> {stop.area}</p>}
                  <p className="text-sm text-muted-foreground mt-1">{stop.description}</p>
                  <div className="flex flex-wrap gap-3 mt-2 text-sm">
                    {stop.duration && <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" /> {stop.duration}</span>}
                    {stop.estimatedCost != null && <span className="inline-flex items-center gap-1 text-success font-semibold"><Wallet className="w-3.5 h-3.5" /> ₹{stop.estimatedCost}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}