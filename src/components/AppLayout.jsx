import React from 'react';
import { Outlet } from 'react-router-dom';
import BottomNav from '@/components/BottomNav';
import VoiceAssistant from '@/components/VoiceAssistant';
import OfflineBanner from '@/components/OfflineBanner';
import GuestAccountCard from '@/components/GuestAccountCard';
import GuestPlanMoveCard from '@/components/GuestPlanMoveCard';

export default function AppLayout() {

  return (
    <div className="min-h-screen bg-background">
      <OfflineBanner />
      <GuestAccountCard />
      <GuestPlanMoveCard />
      <VoiceAssistant>
        <main className="pb-32 min-h-screen" style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
          <Outlet />
        </main>
        <BottomNav />
      </VoiceAssistant>
    </div>
  );
}