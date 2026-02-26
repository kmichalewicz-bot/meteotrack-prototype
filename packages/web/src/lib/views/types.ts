import type { UserType, StaffRole } from '@meteotrack/shared';

export type StaffView = 'klient' | 'opiekun' | 'delivery' | 'admin';

export interface NavItemConfig {
  href: string;
  label: string;
  icon: React.ComponentType;
  badge?: string;
}

export interface NavSection {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export interface ViewConfig {
  id: StaffView;
  label: string;
  labelShort: string;
  color: string;
  allowedUserTypes: UserType[];
  allowedStaffRoles: StaffRole[];
  navSections: NavSection[];
}
