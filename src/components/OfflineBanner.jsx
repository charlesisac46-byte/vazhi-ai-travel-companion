import React from 'react';
import { useOnlineStatus } from '@/hooks/use-online';
import { useLanguage } from '@/lib/LanguageContext';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { lang } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      className="fixed top-0 inset-x-0 z-[60] bg-destructive text-destructive-foreground text-sm font-semibold flex items-center justify-center gap-2 py-2 px-4 text-center"
      style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top))' }}
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      {lang === 'ta' ? 'இணையம் இல்லை — சேமிக்கப்பட்ட தரவு காட்டப்படுகிறது.' : "You're offline — showing saved data."}
    </div>
  );
}