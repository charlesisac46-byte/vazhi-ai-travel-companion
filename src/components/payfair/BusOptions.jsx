import React from 'react';
export default function BusOptions({ result, lang }) {
  const options = result.busOptions || [];
  if (!options.length) return null;
  return <div className="mt-4">
    <h3 className="font-heading font-bold text-sm">{lang === 'ta' ? 'பேருந்து வழிகள்' : 'Bus options'}</h3>
    <div className="mt-2 space-y-2">{options.map((option, i) => <div key={i} className="bg-card rounded-xl p-3 text-sm break-words">
      <p className="font-bold text-foreground">{option.type === 'direct' ? (lang === 'ta' ? 'நேரடி பேருந்து' : 'Direct bus') : (lang === 'ta' ? 'மாறிச் செல்லும் பேருந்து' : 'Change buses')} · {option.busNumbers.join(' → ')}</p>
      {option.boardAt && <p className="text-muted-foreground mt-1">{lang === 'ta' ? `${option.boardAt} இல் ஏறவும்` : `Board at ${option.boardAt}`}{option.walkFromM != null && (lang === 'ta' ? ` (சுமார் ${option.walkFromM} மீ நடை)` : ` (about ${option.walkFromM} m walk)`)}</p>}
      {option.alightAt && <p className="text-muted-foreground mt-1">{lang === 'ta' ? `${option.alightAt} இல் இறங்கவும்` : `Get off at ${option.alightAt}`}{option.walkToM != null && (lang === 'ta' ? ` (சேருமிடத்திற்கு சுமார் ${option.walkToM} மீ)` : ` (about ${option.walkToM} m to your destination)`)}</p>}
      {option.limitedService && <p className="text-muted-foreground mt-1">{lang === 'ta' ? 'வெளியிடப்பட்ட பயணங்கள் குறைவு; நேரத்தைச் சரிபார்க்கவும்.' : 'Limited published departures; check the timetable.'}</p>}
      {option.type === 'through' && <p className="text-muted-foreground mt-1">{lang === 'ta' ? 'மாறும் இடம்' : 'Change at'}: {option.viaStops.join(', ')}</p>}
      <p className="text-muted-foreground mt-1">{lang === 'ta' ? 'கட்டண வரம்பு' : 'Indicative fare'}: ₹{option.totalLow ?? option.busNumbers.length * 6}–₹{option.totalHigh ?? option.busNumbers.length * 81}</p>
      {option.sourceUrl && <a className="inline-flex items-center min-h-[44px] underline text-primary" target="_blank" rel="noopener noreferrer" href={option.sourceUrl}>{lang === 'ta' ? 'வழித்தட ஆதாரம்' : 'Route source'}</a>}
      {option.secondSourceUrl && <a className="inline-flex items-center min-h-[44px] underline text-primary ml-3" target="_blank" rel="noopener noreferrer" href={option.secondSourceUrl}>{lang === 'ta' ? 'இரண்டாம் வழித்தடம்' : 'Second route source'}</a>}
    </div>)}</div>
  </div>;
}