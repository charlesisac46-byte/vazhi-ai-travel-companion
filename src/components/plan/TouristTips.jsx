import React from 'react';
import { useLanguage } from '@/lib/LanguageContext';
export default function TouristTips() {
  const { lang } = useLanguage();
  return <section className="bg-secondary rounded-2xl p-4 whitespace-normal break-words">
    <h2 className="font-bold font-heading">{lang==='ta'?'சுற்றுலாப் பயணக் குறிப்புகள்':'Tourist tips'}</h2>
    <p className="text-sm mt-2 leading-relaxed">{lang==='ta'?'சிறிய ரூபாய் நோட்டுகளை எடுத்துச் செல்லுங்கள். கோயில்களில் தோள்களையும் முழங்கால்களையும் மறைக்கும் உடை அணியுங்கள். ஆட்டோவில் ஏறும் முன் மீட்டர் போட முடியுமா என்று கேளுங்கள். நண்பகல் வெயிலைத் தவிர்த்து குடிநீர் எடுத்துச் செல்லுங்கள்.':'Carry small cash. Cover shoulders and knees at temples. Ask “Can you use the meter?” before boarding an auto. Avoid midday heat and carry drinking water.'}</p>
  </section>;
}