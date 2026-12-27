import React, { useState } from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import { useLocalizedPlans } from '@/lib/localizePlan';
import { useOnlineStatus } from '@/hooks/use-online';
import { useAuth } from '@/lib/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { getLiveCrowdLevel } from '@/lib/crowd';
import PlaceImage from '@/components/PlaceImage';
import PlaceAccessibility from '@/components/PlaceAccessibility';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { MapPin, Sparkles, Plus, CheckCircle2, Loader2, MapPinned, IndianRupee, ChevronDown, Radio } from 'lucide-react';

const CROWD = {
  low: { en: 'Low crowd', ta: 'குறைந்த கூட்டம்', color: 'bg-primary text-white' },
  medium: { en: 'Medium', ta: 'நடுத்தரம்', color: 'bg-accent text-white' },
  high: { en: 'Crowded', ta: 'அதிக கூட்டம்', color: 'bg-foreground text-background' }
};

export default function PlaceDetail({ place, plans, addToPlan, adding, added, liveCrowd }) {
  const { lang } = useLanguage();
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const { plans: localizedPlans, loading: translating } = useLocalizedPlans(plans, lang, 'title', useOnlineStatus(), user?.id);
  const [selectedPlan, setSelectedPlan] = useState(plans && plans.length ? plans[0].id : '');
  const [pickerOpen, setPickerOpen] = useState(false);
  const crowd = CROWD[liveCrowd ? liveCrowd.level : getLiveCrowdLevel(place)] || CROWD.medium;
  const selectedPlanObj = localizedPlans.find((p) => p.id === selectedPlan);

  return (
    <div>
      <div className="relative h-48 -mx-6 -mt-2 md:-mx-6 bg-muted">
        <PlaceImage place={place} className="w-full h-full" />
      </div>
      <div className="mt-4 px-1">
        <h2 className="text-2xl font-bold font-heading break-words">{lang === 'ta' && place.nameTamil ? place.nameTamil : place.name}</h2>
        <div className="flex flex-wrap gap-2 mt-2">
          <span className={'inline-flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full ' + crowd.color}>
            {liveCrowd && <Radio className="w-3 h-3" />}
            {lang === 'ta' ? crowd.ta : crowd.en}
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full bg-secondary text-foreground"><MapPin className="w-3 h-3" /> {lang === 'ta' ? place.areaTamil : place.area}</span>
          {place.lesserKnown && <span className="inline-flex items-center gap-1 text-sm font-bold px-2 py-1 rounded-full bg-accent text-white"><Sparkles className="w-3 h-3" /> {lang === 'ta' ? 'மறைக்கப்பட்ட இடம்' : 'Lesser-known'}</span>}
          {typeof place.typicalCost === 'number' && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full bg-secondary text-secondary-foreground"><IndianRupee className="w-3 h-3" /> {place.typicalCost > 0 ? place.typicalCost + (lang === 'ta' ? '/நபர்' : '/person') : (lang === 'ta' ? 'இலவசம்' : 'Free')}</span>
          )}
        </div>
        {liveCrowd && liveCrowd.reason && (
          <p className="mt-2 inline-flex items-start gap-1.5 text-sm text-muted-foreground break-words">
            <Radio className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" /> {liveCrowd.reason}
          </p>
        )}
        <p className="mt-3 text-foreground leading-relaxed break-words">{lang === 'ta' && place.descriptionTamil ? place.descriptionTamil : place.description}</p>
        {place.tips && (
          <div className="mt-3 p-3 rounded-xl bg-secondary">
            <p className="text-sm font-semibold text-accent uppercase">{lang === 'ta' ? 'உதவிக்குறிப்பு' : 'Local tip'}</p>
            <p className="text-sm mt-1 break-words">{lang === 'ta' && place.tipsTamil ? place.tipsTamil : place.tips}</p>
          </div>
        )}
        <PlaceAccessibility place={place} />
      </div>

      {/* Add to plan */}
      <div className="mt-5 border-t pt-4">
        <p className="font-bold font-heading flex items-center gap-2"><MapPinned className="w-5 h-5 text-accent" /> {lang === 'ta' ? 'திட்டத்தில் சேர்க்க' : 'Add to a plan'}</p>
        {plans && plans.length ? (
          <div className="mt-3 space-y-3">
            {isMobile ? (
              <>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="w-full min-h-[56px] h-auto py-3 px-4 rounded-xl bg-card border border-border text-base flex items-center justify-between gap-2 whitespace-normal break-words"
                >
                  <span className="min-w-0 break-words text-left">{translating ? (lang==='ta'?'மொழிபெயர்க்கிறது...':'Translating...') : selectedPlanObj ? selectedPlanObj.title : (lang === 'ta' ? 'திட்டத்தை தேர்ந்தெடுக்கவும்' : 'Choose a plan')}</span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                </button>
                <Drawer open={pickerOpen} onOpenChange={setPickerOpen}>
                  <DrawerContent>
                    <DrawerHeader className="text-left">
                      <DrawerTitle>{lang === 'ta' ? 'திட்டத்தை தேர்ந்தெடுக்கவும்' : 'Choose a plan'}</DrawerTitle>
                    </DrawerHeader>
                    <div className="px-4 pb-6 space-y-2">
                      {localizedPlans.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => { setSelectedPlan(p.id); setPickerOpen(false); }}
                          className={'w-full min-h-[44px] text-left whitespace-normal break-words px-4 py-3 rounded-xl font-semibold transition-colors ' + (selectedPlan === p.id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground hover:bg-secondary/70')}
                        >
                          {translating && p.language !== lang ? <span className="inline-block h-4 w-28 rounded bg-muted animate-pulse" /> : p.title}
                        </button>
                      ))}
                    </div>
                  </DrawerContent>
                </Drawer>
              </>
            ) : (
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger className="w-full min-h-[56px] h-auto py-3 px-3 whitespace-normal break-words rounded-xl bg-card border border-border text-base">
                  <SelectValue placeholder={lang === 'ta' ? 'திட்டத்தை தேர்ந்தெடுக்கவும்' : 'Choose a plan'} />
                </SelectTrigger>
                <SelectContent>
                  {localizedPlans.map((p) => <SelectItem key={p.id} value={p.id}>{translating && p.language !== lang ? (lang === 'ta' ? 'மொழிபெயர்க்கிறது...' : 'Translating...') : p.title}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {added ? (
              <div className="flex items-center justify-center gap-2 text-success font-bold py-3">
                <CheckCircle2 className="w-5 h-5" /> {lang === 'ta' ? 'திட்டத்தில் சேர்க்கப்பட்டது!' : 'Added to plan!'}
              </div>
            ) : (
              <Button onClick={() => addToPlan(selectedPlan)} disabled={adding} className="w-full h-auto min-h-[56px] py-3 whitespace-normal break-words text-center leading-snug [&_svg]:shrink-0 bg-accent hover:bg-accent/90 text-white font-bold">
                {adding ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Plus className="w-5 h-5 mr-2" />}
                {lang === 'ta' ? 'இந்த இடத்தை சேர்க்க' : 'Add this place'}
              </Button>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground mt-2">{lang === 'ta' ? 'முதலில் ஒரு திட்டத்தை உருவாக்குங்கள்.' : 'Create a plan first to add places.'}</p>
        )}
      </div>
    </div>
  );
}