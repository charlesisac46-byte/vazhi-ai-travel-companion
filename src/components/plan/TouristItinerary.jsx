import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/lib/LanguageContext';
import TouristTips from '@/components/plan/TouristTips';
export default function TouristItinerary({ plan }) {
  const { lang } = useLanguage();
  const stopsTotal=(plan.itinerary||[]).flatMap(d=>d.stops||[]).reduce((n,s)=>n+(s.estimatedCost||0),0);
  return <div className="space-y-5 whitespace-normal break-words">
    <TouristTips />
    <p className="text-sm text-muted-foreground">{plan.summary}</p>
    <div className="bg-secondary rounded-2xl p-4 text-sm">
      <p className="font-bold">{lang==='ta'?'முழுக் குழுவின் மதிப்பிட்ட செலவு':'Estimated whole-group cost'}: ₹{plan.totalEstimatedCost}</p>
      <p className="mt-1">{lang==='ta'?'இடங்களும் உணவும்':'Stops and meals'}: ₹{stopsTotal}</p>
      <p className="mt-1">{lang==='ta'?'பயணத்திற்கும் எதிர்பாராத செலவுகளுக்கும் ஒதுக்கீடு':'Travel and contingency reserve'}: ₹{Math.max(0,plan.totalEstimatedCost-stopsTotal)}</p>
      <p className="mt-1">{lang==='ta'?'இது கட்டண மதிப்பீடு அல்ல; பயணத்திற்கு முன் நியாய கட்டணம் தாவலைப் பாருங்கள்.':'This reserve is not a fare quote; check Pay Fair before travelling.'}</p>
    </div>
    {(plan.itinerary||[]).map(day=><section key={day.day} className="rounded-2xl border border-border bg-card overflow-hidden">
      <h2 className="bg-primary text-primary-foreground p-4 font-bold">{lang==='ta'?'நாள்':'Day'} {day.day}: {day.title}</h2>
      <div className="divide-y divide-border">{(day.stops||[]).map((stop,index)=><article key={index} className="p-4" data-tourist-stop>
        <p className="text-sm font-semibold text-accent">{stop.time}</p>
        <h3 className="font-bold font-heading mt-1">{stop.name}</h3>
        <p className="text-sm text-muted-foreground">{stop.area}</p>
        <p className="text-sm mt-2">{stop.description}</p>
        <p className="text-sm font-semibold mt-2">{lang==='ta'?'குழுவின் மதிப்பிட்ட செலவு':'Estimated group cost'}: ₹{stop.estimatedCost}</p>
        <p className="text-sm mt-2">{stop.tip}</p>
        <Link to="/pay-fair" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-accent underline mt-2">{lang==='ta'?'எப்படிச் செல்வது: நியாய கட்டணம்':'How to get there: Pay Fair'}</Link>
      </article>)}</div>
    </section>)}
  </div>;
}