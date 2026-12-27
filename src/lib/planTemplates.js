import { Heart, Users, Wallet, Landmark, Waves, UtensilsCrossed } from 'lucide-react';

export const PLAN_TEMPLATES = [
  {
    key: 'romantic',
    en: 'Romantic Day',
    ta: 'காதல் நாள்',
    budget: 3000,
    groupSize: 2,
    tripLength: 1,
    relationship: 'couple',
    interests: [],
    icon: Heart
  },
  {
    key: 'family',
    en: 'Family Day',
    ta: 'குடும்ப நாள்',
    budget: 5000,
    groupSize: 4,
    tripLength: 1,
    relationship: 'family',
    interests: [],
    icon: Users
  },
  {
    key: 'budget',
    en: 'Budget Explorer',
    ta: 'குறைந்த செலவு பயணம்',
    budget: 800,
    groupSize: 1,
    tripLength: 1,
    relationship: 'solo',
    interests: [],
    icon: Wallet
  },
  {
    key: 'temple-tour',
    en: 'Full Day Temple Tour',
    ta: 'முழு நாள் கோயில் சுற்றுப்பயணம்',
    budget: 1500,
    groupSize: 2,
    tripLength: 1,
    relationship: 'family',
    interests: ['Temples', 'Heritage'],
    icon: Landmark
  },
  {
    key: 'beaches-sunsets',
    en: 'Beaches and Sunsets',
    ta: 'கடற்கரைகளும் மாலை வெளிச்சமும்',
    budget: 1200,
    groupSize: 2,
    tripLength: 1,
    relationship: 'couple',
    interests: ['Beaches'],
    icon: Waves
  },
  {
    key: 'foodie-adventure',
    en: 'Foodie Chennai Adventure',
    ta: 'உணவு ரசிகர் சென்னை பயணம்',
    budget: 2000,
    groupSize: 2,
    tripLength: 1,
    relationship: 'friends',
    interests: ['Food'],
    icon: UtensilsCrossed
  }
];