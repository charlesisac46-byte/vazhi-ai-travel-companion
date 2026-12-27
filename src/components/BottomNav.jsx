import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTabNavigation } from '@/components/TabNavigationProvider';
import { useLanguage } from '@/lib/LanguageContext';
import { Home, MapPinned, IndianRupee, Compass, MessageCircle } from 'lucide-react';

const TABS = [
  { to: '/', en: 'Home', ta: 'முகப்பு', icon: Home },
  { to: '/plan', en: 'Plan', ta: 'திட்டம்', icon: MapPinned },
  { to: '/pay-fair', en: 'Pay Fair', ta: 'நியாய கட்டணம்', icon: IndianRupee },
  { to: '/explore', en: 'Explore', ta: 'ஆராயுங்கள்', icon: Compass },
  { to: '/chat', en: 'Chat', ta: 'உரையாடல்', icon: MessageCircle }
];

export default function BottomNav() {
  const { selectTab } = useTabNavigation();
  const { lang } = useLanguage();
  const handleTabClick = (e, to) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    selectTab(to);
  };

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-primary text-primary-foreground border-t border-primary"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto max-w-3xl grid grid-cols-5 min-w-0">
        {TABS.map(({ to, en, ta, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={(e) => handleTabClick(e, to)}
            className={({ isActive }) =>
              'flex flex-col items-center justify-center gap-1 py-2.5 px-1 transition-colors ' +
              (isActive ? 'text-accent' : 'text-primary-foreground/80 hover:text-primary-foreground')
            }
          >
            {({ isActive }) => (
              <>
                <div className={'flex items-center justify-center w-11 h-11 rounded-full transition-colors ' + (isActive ? 'bg-accent/15' : '')}>
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.6 : 2} />
                </div>
                <span className={'font-semibold text-center px-0.5 w-full ' + (lang === 'ta' ? 'font-tamil text-xs leading-[1.1] whitespace-normal break-words' : 'text-sm leading-tight whitespace-normal break-words')}>{lang === 'ta' ? ta : en}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}