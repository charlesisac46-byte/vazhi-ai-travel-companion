import React from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import AccessibilityBadge from '@/components/AccessibilityBadge';

export default function PlaceAccessibility({ place }) {
  const { lang } = useLanguage();
  const notes = lang === 'ta' ? place.accessNotesTamil : place.accessNotes;
  return <section className="mt-4 pt-4 border-t border-border whitespace-normal break-words text-left" aria-label={lang === 'ta' ? 'அணுகல் வசதி' : 'Accessibility'}>
    <h3 className="font-bold font-heading mb-2">{lang === 'ta' ? 'அணுகல் வசதி' : 'Accessibility'}</h3>
    <AccessibilityBadge place={place} />
    {notes && <p className="mt-2 text-sm leading-relaxed">{notes}</p>}
    {place.accessVerified !== true && <p className="mt-2 text-sm text-muted-foreground">{lang === 'ta' ? 'சரிபார்க்கப்படவில்லை. செல்லும் முன் உறுதிப்படுத்துங்கள்.' : 'Not verified, please check before you go'}</p>}
  </section>;
}