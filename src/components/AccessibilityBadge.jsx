import React from 'react';
import { Accessibility, CircleHelp, CircleX } from 'lucide-react';
import { useLanguage } from '@/lib/LanguageContext';

const STATUS = {
  yes: { en: 'Wheelchair friendly', ta: 'சக்கர நாற்காலிக்கு ஏற்றது', color: 'text-access-yes bg-access-yes/10', icon: Accessibility },
  partial: { en: 'Partly accessible', ta: 'ஓரளவு அணுகக்கூடியது', color: 'text-access-partial bg-access-partial/10', icon: Accessibility },
  no: { en: 'Not accessible', ta: 'அணுக முடியாது', color: 'text-access-no bg-access-no/10', icon: CircleX },
  unknown: { en: 'Access not checked', ta: 'அணுகல் சரிபார்க்கப்படவில்லை', color: 'text-muted-foreground bg-muted', icon: CircleHelp }
};
export default function AccessibilityBadge({ place }) {
  const { lang } = useLanguage();
  const status = STATUS[place.wheelchairAccess] || STATUS.unknown;
  const Icon = status.icon;
  return <span data-access={place.wheelchairAccess || 'unknown'} className={'inline-flex max-w-full items-start gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold whitespace-normal break-words ' + status.color}><Icon className="w-4 h-4 shrink-0 mt-0.5" /><span>{status[lang] || status.en}</span></span>;
}