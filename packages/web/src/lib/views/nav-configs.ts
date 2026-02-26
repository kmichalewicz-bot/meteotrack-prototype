import type { NavSection } from './types';
import {
  DashIcon, FieldIcon, WeatherIcon, SowingIcon, InventoryIcon,
  PlansIcon, TreatmentIcon, ApprovalIcon, CopilotIcon,
  CrmDashIcon, ContactIcon, CompanyIcon, DealIcon, ProductIcon, QuoteIcon, CrmSettingsIcon,
  QueueIcon, TaskIcon, FieldWorkIcon, SampleIcon, CommIcon, WorkerIcon,
  UsersIcon, StaffIcon, SyncIcon, RetentionIcon, AuditIcon, AdminIcon,
} from './icons';

/** Exact replica of current sidebar: Glowne + Zarzadzanie */
export const NAV_KLIENT: NavSection[] = [
  {
    id: 'glowne',
    label: 'Glowne',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: DashIcon },
      { href: '/fields', label: 'Pola', icon: FieldIcon },
      { href: '/sowing', label: 'Plan zasiewow', icon: SowingIcon },
      { href: '/weather', label: 'Pogoda', icon: WeatherIcon },
      { href: '/inventory', label: 'Magazyn', icon: InventoryIcon },
    ],
  },
  {
    id: 'zarzadzanie',
    label: 'Zarzadzanie',
    items: [
      { href: '/plans', label: 'Plany nawozowe', icon: PlansIcon },
      { href: '/treatments', label: 'Zabiegi', icon: TreatmentIcon },
      { href: '/approvals', label: 'Akceptacje', icon: ApprovalIcon },
      { href: '/copilot', label: 'Copilot', icon: CopilotIcon, badge: 'Nowe' },
    ],
  },
];

/** CRM-focused view for sales/support staff */
export const NAV_OPIEKUN: NavSection[] = [
  {
    id: 'crm',
    label: 'CRM',
    items: [
      { href: '/crm', label: 'Dashboard CRM', icon: CrmDashIcon },
      { href: '/crm/contacts', label: 'Kontakty', icon: ContactIcon },
      { href: '/crm/companies', label: 'Firmy', icon: CompanyIcon },
      { href: '/crm/deals', label: 'Transakcje', icon: DealIcon },
      { href: '/crm/quotes', label: 'Oferty', icon: QuoteIcon },
      { href: '/crm/leads', label: 'Leady', icon: ContactIcon },
      { href: '/crm/analytics', label: 'Analityka', icon: DealIcon },
      { href: '/communication', label: 'Komunikacja', icon: CommIcon },
      { href: '/communication/calls', label: 'Polaczenia', icon: CommIcon },
      { href: '/communication/agent-panel', label: 'Panel agenta', icon: WorkerIcon },
    ],
  },
  {
    id: 'produkty',
    label: 'Produkty i ustawienia',
    items: [
      { href: '/crm/products', label: 'Produkty', icon: ProductIcon },
      { href: '/crm/import', label: 'Import danych', icon: QueueIcon },
      { href: '/crm/settings', label: 'Ustawienia CRM', icon: CrmSettingsIcon },
    ],
  },
];

/** Admin view for platform administrators */
export const NAV_ADMIN: NavSection[] = [
  {
    id: 'uzytkownicy',
    label: 'Zarzadzanie',
    items: [
      { href: '/admin/users', label: 'Uzytkownicy', icon: UsersIcon },
      { href: '/admin/users/staff', label: 'Pracownicy', icon: StaffIcon },
      { href: '/admin/users/sync', label: 'Synchronizacja', icon: SyncIcon },
      { href: '/admin/users/retention', label: 'Retencja danych', icon: RetentionIcon },
      { href: '/admin/audit-log', label: 'Dziennik audytu', icon: AuditIcon },
    ],
  },
  {
    id: 'konfiguracja',
    label: 'Konfiguracja',
    items: [
      { href: '/admin/config', label: 'Ustawienia platformy', icon: AdminIcon },
    ],
  },
];

/** Operations/delivery view for ops staff */
export const NAV_DELIVERY: NavSection[] = [
  {
    id: 'operacje',
    label: 'Operacje',
    items: [
      { href: '/ops/queue', label: 'Kolejka zamowien', icon: QueueIcon },
      { href: '/ops/tasks', label: 'Aktywne zadania', icon: TaskIcon },
      { href: '/ops/field-work', label: 'Prace polowe', icon: FieldWorkIcon },
      { href: '/ops/samples', label: 'Pobor probek', icon: SampleIcon },
    ],
  },
  {
    id: 'koordynacja',
    label: 'Koordynacja',
    items: [
      { href: '/communication', label: 'Komunikacja', icon: CommIcon },
      { href: '/communication/calls', label: 'Polaczenia', icon: CommIcon },
      { href: '/communication/agent-panel', label: 'Panel agenta', icon: WorkerIcon },
      { href: '/ops/workers', label: 'Koordynacja pracownikow', icon: WorkerIcon },
    ],
  },
];
