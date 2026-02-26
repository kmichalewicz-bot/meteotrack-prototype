'use client';

import { Logo } from '@/components/auth/logo';
import { NavItem } from './nav-item';
import { ViewSwitcher } from '@/components/ui/view-switcher';
import { useAuth } from '@/lib/auth-context';
import { useMockData } from '@/lib/mock-data-context';
import { useView } from '@/lib/view-context';
import type { MockFarm } from '@/lib/mock-data/types';
import { FarmIcon, ChevronIcon, SettingsIcon, LogoutIcon, AdminIcon } from '@/lib/views/icons';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  farms: MockFarm[];
  selectedFarmId: string;
  onFarmChange: (id: string) => void;
}

export function Sidebar({ isOpen, onClose, farms, selectedFarmId, onFarmChange }: SidebarProps) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user, firebaseUser, logout } = useAuth();
  const { isSuperAdmin, seasonPlanStatuses } = useMockData();
  const { activeView, activeViewConfig } = useView();
  const pendingApprovalCount = Object.values(seasonPlanStatuses).filter((s) => s === 'review').length;

  const showFarmSelector = activeView === 'klient';

  const activeFarm = selectedFarmId === 'all' ? null : farms.find(f => f.id === selectedFarmId);
  const totalHa = selectedFarmId === 'all'
    ? farms.reduce((s, f) => s + f.total_hectares, 0)
    : (activeFarm?.total_hectares ?? 0);
  const totalFields = selectedFarmId === 'all'
    ? farms.reduce((s, f) => s + f.fields.length, 0)
    : (activeFarm?.fields.length ?? 0);

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 bottom-0 w-[280px] bg-white border-r border-soil-200 z-50 flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-5 border-b border-soil-100"><Logo size="sm" showTagline={false} /></div>

        {/* View switcher - visible in sidebar for all screen sizes */}
        <div className="px-3 pt-3 pb-1">
          <ViewSwitcher />
        </div>

        {showFarmSelector && (
          <div className="px-3 pt-4 pb-2">
            <div className="relative">
              <select
                value={selectedFarmId}
                onChange={(e) => onFarmChange(e.target.value)}
                className="appearance-none w-full pl-8 pr-7 py-2.5 rounded-lg border border-soil-200 bg-soil-50 text-sm font-body font-medium text-soil-800 cursor-pointer focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors hover:bg-soil-100"
              >
                <option value="all">Wszystkie gospodarstwa</option>
                {farms.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-soil-500 pointer-events-none"><FarmIcon /></div>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 text-soil-400 pointer-events-none"><ChevronIcon /></div>
            </div>
            <div className="flex items-center gap-2 mt-2 px-1">
              <span className="text-[11px] text-soil-500 font-body">{totalFields} pol</span>
              <span className="text-soil-300">&middot;</span>
              <span className="text-[11px] text-soil-500 font-mono">{totalHa.toFixed(2)} ha</span>
            </div>
          </div>
        )}

        <nav className="flex-1 py-3 px-3 space-y-1 overflow-y-auto">
          {activeViewConfig.navSections.map((section, idx) => (
            <div key={section.id}>
              <div className={idx > 0 ? 'pt-4 pb-1' : ''}>
                <p className="px-4 text-[10px] font-semibold text-soil-400 uppercase tracking-wider mb-2 font-body">{section.label}</p>
              </div>
              {section.items.map((item) => {
                const dynamicBadge = item.href === '/approvals' && pendingApprovalCount > 0
                  ? String(pendingApprovalCount)
                  : item.badge;
                return (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={<item.icon />}
                    badge={dynamicBadge}
                  />
                );
              })}
            </div>
          ))}

          {isSuperAdmin && (
            <>
              <div className="pt-4 pb-1"><p className="px-4 text-[10px] font-semibold text-soil-400 uppercase tracking-wider mb-2 font-body">Admin</p></div>
              <NavItem href="/admin/crop-config" label="Konfiguracja upraw" icon={<AdminIcon />} />
              <NavItem href="/admin/product-sync" label="Baza produktow" icon={<SettingsIcon />} />
            </>
          )}

          <div className="pt-4"><div className="border-t border-soil-100 pt-4">
            <NavItem href="/settings" label="Ustawienia" icon={<SettingsIcon />} />
            <button onClick={logout} className="flex items-center gap-3 px-4 py-2.5 w-full text-soil-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
              <div className="w-5 h-5"><LogoutIcon /></div><span className="text-sm font-body">Wyloguj sie</span>
            </button>
          </div></div>
        </nav>
      </aside>
    </>
  );
}
