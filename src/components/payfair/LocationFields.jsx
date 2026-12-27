import React, { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { getCurrentPosition } from '@/lib/geolocation';
import PlaceField from '@/components/payfair/PlaceField';

export default function LocationFields({ lang, from, to, coords, setFrom, setTo, stationMode, busMode, dismissKey }) {
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  const handleUseLocation = async () => {
    setLocError('');
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      setFrom(lang === 'ta' ? 'எனது தற்போதைய இருப்பிடம்' : 'My current location', pos);
    } catch {
      setLocError(lang === 'ta'
        ? 'இருப்பிடத்தைப் பெற முடியவில்லை. தயவுசெய்து தட்டச்சு செய்யவும்.'
        : "Couldn't get your location. Please type it instead.");
    } finally {
      setLocating(false);
    }
  };

  // Each field owns its own coordinate. Typing clears only that field; picking sets only that field.
  const handleFrom = (v, c) => setFrom(v, c || null);
  const handleTo = (v, c) => setTo(v, c || null);

  const handleSwap = () => {
    const f = from, t = to, fc = coords?.from || null, tc = coords?.to || null;
    setFrom(t, tc);
    setTo(f, fc);
  };

  return (
    <div>
      <PlaceField
        dismissKey={dismissKey}
        id="from"
        label={lang === 'ta' ? 'புறப்படும் இடம்' : 'From'}
        value={from}
        onChange={handleFrom}
        placeholder={stationMode
          ? (lang === 'ta' ? 'நிலையத்தின் பெயர் அல்லது குறியீடு, எ.கா. TRL' : 'Station name or code, e.g. TRL')
          : (lang === 'ta' ? 'தற்போதைய இருப்பிடம் அல்லது ஒரு இடம்' : 'Current location or a place')}
        allowLocate={!stationMode}
        busNearest={busMode}
        stationMode={stationMode}
        picked={!!coords?.from}
        lang={lang}
        onLocate={handleUseLocation}
        locError={locError}
        disableMapPin={locating}
        showLocationFrom={lang === 'ta' ? 'எனது இருப்பிடத்தைப் பயன்படுத்து' : 'Use my location'}
      />

      <div className="flex justify-center -my-1.5 relative z-30">
        <button
          type="button"
          onClick={handleSwap}
          aria-label={lang === 'ta' ? 'இடங்களை மாற்று' : 'Swap places'}
          className="w-11 h-11 flex items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/70 border-4 border-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      <PlaceField
        dismissKey={dismissKey}
        id="to"
        label={lang === 'ta' ? 'சேருமிடம்' : 'To'}
        value={to}
        onChange={handleTo}
        stationMode={stationMode}
        picked={!!coords?.to}
        lang={lang}
        placeholder={stationMode
          ? (lang === 'ta' ? 'நிலையத்தின் பெயர் அல்லது குறியீடு' : 'Station name or code')
          : (lang === 'ta' ? 'எங்கே? எ.கா. டி. நகர்' : 'Where to? e.g. T. Nagar')}
      />
    </div>
  );
}