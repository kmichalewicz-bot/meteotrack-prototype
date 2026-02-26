'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const DashboardIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <rect x="1" y="1" width="5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    <rect x="8" y="1" width="5" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    <rect x="1" y="8.5" width="5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    <rect x="8" y="6.5" width="5" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

const CalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M1.5 5.5H12.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M4.5 1V3.5M9.5 1V3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const MapIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M1.5 3.5V12L5 10L9 12L12.5 10V1.5L9 3.5L5 1.5L1.5 3.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M5 1.5V10M9 3.5V12" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

const ReportIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <rect x="2" y="1" width="10" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M5 4H9M5 7H9M5 10H7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const SettingsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M7 1V2.5M7 11.5V13M13 7H11.5M2.5 7H1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const AddIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M7 3V11M3 7H11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

interface NavTab {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
  accent?: boolean;
}

const tabs: NavTab[] = [
  { href: '/treatments', label: 'Przeglad', icon: <DashboardIcon />, exact: true },
  { href: '/treatments/calendar', label: 'Kalendarz', icon: <CalendarIcon /> },
  { href: '/treatments/map', label: 'Mapa', icon: <MapIcon /> },
  { href: '/treatments/reports', label: 'Raporty', icon: <ReportIcon /> },
  { href: '/treatments/settings', label: 'Ustawienia', icon: <SettingsIcon /> },
  { href: '/treatments/new', label: 'Nowy zabieg', icon: <AddIcon />, accent: true },
];

export function TreatmentsNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 bg-soil-100 rounded-lg p-1">
      {tabs.map((tab) => {
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);

        const baseClasses = 'flex items-center gap-1.5 py-2 px-3.5 text-sm font-body font-medium rounded-md transition-all';

        let stateClasses: string;
        if (isActive && tab.accent) {
          stateClasses = 'bg-field-700 text-white shadow-sm';
        } else if (isActive) {
          stateClasses = 'bg-white text-soil-900 shadow-sm';
        } else if (tab.accent) {
          stateClasses = 'text-field-700 hover:text-field-800 hover:bg-field-50';
        } else {
          stateClasses = 'text-soil-500 hover:text-soil-700';
        }

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`${baseClasses} ${stateClasses}`}
          >
            {tab.icon}
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
