'use client';

import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense } from 'react';
import { SettingsTabs, type SettingsTab } from '@/components/settings/settings-tabs';
import { ProfileTab } from '@/components/settings/profile-tab';
import { FarmsTab } from '@/components/settings/farms-tab';
import { PlanTab } from '@/components/settings/plan-tab';
import { TeamTab } from '@/components/settings/team-tab';

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialTab = (searchParams.get('tab') as SettingsTab) || 'profile';
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    router.replace(`/settings?tab=${tab}`, { scroll: false });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl text-soil-900">Ustawienia</h1>
        <p className="text-soil-500 text-sm mt-1 font-body">Zarządzaj swoim profilem, gospodarstwami, planem i zespołem</p>
      </div>

      <div className="mb-6">
        <SettingsTabs activeTab={activeTab} onTabChange={handleTabChange} showTeamTab />
      </div>

      {activeTab === 'profile' && <ProfileTab />}
      {activeTab === 'farms' && <FarmsTab />}
      {activeTab === 'plan' && <PlanTab />}
      {activeTab === 'team' && <TeamTab />}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="max-w-2xl mx-auto">
        <div className="h-8 bg-soil-100 rounded w-1/4 mb-2 animate-pulse" />
        <div className="h-4 bg-soil-100 rounded w-1/3 mb-6 animate-pulse" />
        <div className="h-12 bg-soil-100 rounded mb-6 animate-pulse" />
        <div className="h-48 bg-soil-100 rounded animate-pulse" />
      </div>
    }>
      <SettingsContent />
    </Suspense>
  );
}
