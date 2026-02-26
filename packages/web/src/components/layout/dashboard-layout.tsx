'use client';

import { useState } from 'react';
import { Sidebar } from './sidebar';
import { TopBar } from './top-bar';
import { ImpersonationBanner } from './impersonation-banner';
import { useMockData } from '@/lib/mock-data-context';
import { useAuth } from '@/lib/auth-context';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { farms, selectedFarmId, setSelectedFarmId, operatingMode, setOperatingMode, alerts } = useMockData();
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-soil-50 flex flex-col">
      <ImpersonationBanner />
      <div className="flex flex-1">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          farms={farms}
          selectedFarmId={selectedFarmId}
          onFarmChange={setSelectedFarmId}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar operatingMode={operatingMode} onModeChange={setOperatingMode} userName={user?.display_name || 'Uzytkownik'} alertCount={alerts.filter(a => a.severity !== 'info').length} onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
          <main className="flex-1 p-4 lg:p-6 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
