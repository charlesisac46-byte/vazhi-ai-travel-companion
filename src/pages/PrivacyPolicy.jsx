import React from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import BackHeader from '@/components/BackHeader';
import LanguageToggle from '@/components/LanguageToggle';

export default function PrivacyPolicy() {
  const { lang } = useLanguage();
  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <div className="flex items-center justify-between gap-2"><BackHeader title={lang === 'ta' ? 'தனியுரிமைக் கொள்கை' : 'Privacy Policy'} to="/settings" /><LanguageToggle compact /></div>
      <div className="mt-6 bg-card rounded-2xl border border-border p-5 space-y-4 text-sm text-foreground leading-relaxed">
        <p>{lang === 'ta'
          ? 'வழி உங்கள் தனியுரிமையை மதிக்கிறது. உங்கள் பயண திட்டங்கள், அரட்டை வரலாறு மற்றும் கணக்கு தகவல்கள் உங்கள் அனுபவத்தை மேம்படுத்த மட்டுமே பயன்படுத்தப்படுகின்றன, மற்றும் மூன்றாம் தரப்பினருக்கு விற்கப்படுவதில்லை.'
          : 'Vazhi respects your privacy. Information you provide, including trip plans, chat history, and account details, is used only to power your travel planning experience within the app and is never sold to third parties.'}</p>
        <p>{lang === 'ta'
          ? 'குரல் பதிவுகள் உங்கள் கேள்விகளுக்கு பதிலளிக்க மட்டுமே பயன்படுத்தப்பட்டு, செயலாக்கத்திற்குப் பிறகு சேமிக்கப்படாது.'
          : 'Voice recordings are used only to answer your questions and are not retained after processing.'}</p>
        <p>{lang === 'ta'
          ? 'நியாய கட்டணத்தைக் கணக்கிடுவதற்கு மட்டுமே உங்கள் இருப்பிடம் பயன்படுத்தப்படுகிறது, அது ஒருபோதும் சேமிக்கப்படுவதில்லை.'
          : 'Your location is used only to work out the fare and is never stored.'}</p>
        <p>{lang === 'ta'
          ? 'அமைப்புகள் பக்கத்தில் உங்கள் கணக்கை எந்த நேரத்திலும் நிரந்தரமாக நீக்கலாம், இது உங்கள் அனைத்து தரவையும் நீக்கும்.'
          : 'You can permanently delete your account and all associated data at any time from the Settings page.'}</p>
        <p>{lang === 'ta'
          ? 'கேள்விகள் இருந்தால், ஆப் உள்ளேயே ஆதரவைத் தொடர்பு கொள்ளவும்.'
          : 'If you have questions about this policy, please contact support through the app.'}</p>
      </div>
    </div>
  );
}