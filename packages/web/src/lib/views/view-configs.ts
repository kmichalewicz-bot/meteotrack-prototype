import type { ViewConfig } from './types';
import { NAV_KLIENT, NAV_OPIEKUN, NAV_DELIVERY, NAV_ADMIN } from './nav-configs';

export const VIEW_CONFIGS: ViewConfig[] = [
  {
    id: 'klient',
    label: 'Widok Klient',
    labelShort: 'Klient',
    color: 'bg-field-700',
    allowedUserTypes: ['farmer', 'advisor', 'company', 'partner', 'staff', 'family'],
    allowedStaffRoles: [],
    navSections: NAV_KLIENT,
  },
  {
    id: 'opiekun',
    label: 'Widok Opiekun',
    labelShort: 'Opiekun',
    color: 'bg-harvest-600',
    allowedUserTypes: ['staff'],
    allowedStaffRoles: ['sales', 'support', 'finance', 'admin'],
    navSections: NAV_OPIEKUN,
  },
  {
    id: 'delivery',
    label: 'Widok Delivery',
    labelShort: 'Delivery',
    color: 'bg-blue-600',
    allowedUserTypes: ['staff'],
    allowedStaffRoles: ['ops', 'admin', 'lab', 'field_lead'],
    navSections: NAV_DELIVERY,
  },
  {
    id: 'admin',
    label: 'Widok Admin',
    labelShort: 'Admin',
    color: 'bg-red-600',
    allowedUserTypes: ['staff'],
    allowedStaffRoles: ['admin'],
    navSections: NAV_ADMIN,
  },
];
