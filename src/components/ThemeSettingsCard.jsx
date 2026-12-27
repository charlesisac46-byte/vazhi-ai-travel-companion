import React from 'react';
import { useTheme } from 'next-themes';
import { useLanguage } from '@/lib/LanguageContext';

const OPTIONS = [
  { value: 'system', en: 'System', ta: 'சாதனம்' },
  { value: 'light', en: 'Light', ta: 'ஒளி' },
  { value: 'dark', en: 'Dark', ta: 'இருள்' }
];

export default function ThemeSettingsCard() {
  const { theme, setTheme } = useTheme();
  const { lang } = useLanguage();
  const title = lang === 'ta' ? 'தோற்றம்' : 'Appearance';
  return (
    <section className="mt-6 bg-card rounded-2xl border border-border p-5" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="font-bold font-heading text-foreground">{title}</h2>
      <div role="group" aria-label={title} className="grid grid-cols-3 gap-2 mt-3">
        {OPTIONS.map(option => (
          <button key={option.value} type="button" aria-pressed={(theme || 'system') === option.value}
            onClick={() => setTheme(option.value)}
            className={'min-h-[44px] min-w-0 px-2 py-3 rounded-xl border-2 text-sm font-semibold whitespace-normal break-words leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ' + ((theme || 'system') === option.value ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-foreground border-border hover:border-primary')}>
            {lang === 'ta' ? option.ta : option.en}
          </button>
        ))}
      </div>
    </section>
  );
}