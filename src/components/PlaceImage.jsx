import React from 'react';
import { Image } from '@/components/ui/image';
import { useLanguage } from '@/lib/LanguageContext';
import { Waves, Landmark, TreePine, Mountain, Building2, Store, ScrollText, MapPin } from 'lucide-react';

const CATEGORY_STYLE = {
  beach: { icon: Waves, from: 'from-primary', to: 'to-primary/70' },
  temple: { icon: Landmark, from: 'from-accent', to: 'to-primary' },
  park: { icon: TreePine, from: 'from-primary', to: 'to-primary/70' },
  nature: { icon: Mountain, from: 'from-primary', to: 'to-primary/70' },
  museum: { icon: Building2, from: 'from-accent', to: 'to-primary' },
  market: { icon: Store, from: 'from-accent', to: 'to-primary' },
  heritage: { icon: ScrollText, from: 'from-primary', to: 'to-accent' },
  food: { icon: MapPin, from: 'from-accent', to: 'to-primary' }
};

export default function PlaceImage({ place, className = '' }) {
  const { lang } = useLanguage();
  if (place.imageUrl) {
    return <Image src={place.imageUrl} alt={lang === 'ta' ? place.nameTamil : place.name} className={className} />;
  }
  const style = CATEGORY_STYLE[place.category] || { icon: MapPin, from: 'from-primary', to: 'to-accent' };
  const Icon = style.icon;
  return (
    <div className={'bg-gradient-to-br ' + style.from + ' ' + style.to + ' flex items-center justify-center ' + className}>
      <Icon className="w-12 h-12 text-white/80" strokeWidth={1.5} />
    </div>
  );
}