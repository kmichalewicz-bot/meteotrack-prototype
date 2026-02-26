'use client';

import { usePathname } from 'next/navigation';
import { ModeSwitcher, type OperatingMode } from '@/components/ui/mode-switcher';
import { ViewSwitcher } from '@/components/ui/view-switcher';
import { AccountSwitcher } from '@/components/ui/account-switcher';
import { useView } from '@/lib/view-context';

interface TopBarProps { operatingMode: OperatingMode; onModeChange: (mode: OperatingMode) => void; userName: string; alertCount: number; onMenuToggle: () => void; }

const pageTitles: Record<string, string> = { '/dashboard': 'Dashboard', '/fields': 'Pola', '/weather': 'Pogoda', '/plans': 'Plany nawozowe', '/copilot': 'Copilot', '/crm': 'CRM', '/ops/queue': 'Kolejka zamowien', '/ops/tasks': 'Aktywne zadania', '/ops/field-work': 'Prace polowe', '/ops/samples': 'Pobor probek', '/communication': 'Komunikacja', '/ops/workers': 'Koordynacja' };

export function TopBar({ operatingMode, onModeChange, userName, alertCount, onMenuToggle }: TopBarProps) {
  const pathname = usePathname();
  const { activeView } = useView();
  const pageTitle = pageTitles[pathname] || 'Meteotrack';
  return (
    <header className="h-16 bg-white border-b border-soil-200 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button onClick={onMenuToggle} className="lg:hidden p-2 rounded-lg hover:bg-soil-100 text-soil-600"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 5H17M3 10H17M3 15H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
        <h1 className="font-display text-xl text-soil-900">{pageTitle}</h1>
      </div>
      <div className="hidden md:flex items-center gap-3">
        <ViewSwitcher />
        {activeView === 'klient' && <ModeSwitcher value={operatingMode} onChange={onModeChange} />}
      </div>
      <div className="flex items-center gap-3">
        {activeView !== 'klient' && <AccountSwitcher />}
        <button className="relative p-2 rounded-lg hover:bg-soil-100 text-soil-500 transition-colors">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2C7.24 2 5 4.24 5 7V11L3 13V14H17V13L15 11V7C15 4.24 12.76 2 10 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /><path d="M8 14V15C8 16.1 8.9 17 10 17C11.1 17 12 16.1 12 15V14" stroke="currentColor" strokeWidth="1.4" /></svg>
          {alertCount > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-mono rounded-full flex items-center justify-center">{alertCount > 9 ? '9+' : alertCount}</span>}
        </button>
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-soil-200">
          <div className="w-8 h-8 rounded-full bg-field-100 flex items-center justify-center"><span className="text-sm font-medium text-field-800 font-body">{userName.charAt(0).toUpperCase()}</span></div>
          <span className="text-sm text-soil-700 font-body max-w-[120px] truncate">{userName}</span>
        </div>
      </div>
    </header>
  );
}
