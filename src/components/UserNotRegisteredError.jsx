import React from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';

const UserNotRegisteredError = () => {
  const { lang } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">
      <div className="max-w-md w-full p-8 bg-card rounded-lg shadow-lg border border-border">
        <div className="text-center">
          <div className="flex justify-end mb-4"><LanguageToggle compact /></div>
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-destructive/10">
            <svg className="w-8 h-8 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-4">{lang === 'ta' ? 'அணுகல் கட்டுப்படுத்தப்பட்டுள்ளது' : 'Access restricted'}</h1>
          <p className="text-muted-foreground mb-8">
            {lang === 'ta' ? 'இந்தச் செயலியைப் பயன்படுத்த உங்கள் கணக்கு பதிவு செய்யப்படவில்லை. அணுகலைக் கோர நிர்வாகியைத் தொடர்புகொள்ளுங்கள்.' : 'You are not registered to use this application. Please contact the app administrator to request access.'}
          </p>
          <div className="p-4 bg-muted rounded-md text-sm text-muted-foreground">
            <p>{lang === 'ta' ? 'இது தவறு என்று நினைத்தால்:' : 'If you believe this is an error, you can:'}</p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>{lang === 'ta' ? 'சரியான கணக்கில் உள்நுழைந்துள்ளீர்களா என்று பார்க்கவும்' : 'Verify you are logged in with the correct account'}</li>
              <li>{lang === 'ta' ? 'அணுகலுக்கு நிர்வாகியைத் தொடர்புகொள்ளவும்' : 'Contact the app administrator for access'}</li>
              <li>{lang === 'ta' ? 'வெளியேறி மீண்டும் உள்நுழையவும்' : 'Try logging out and back in again'}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserNotRegisteredError;