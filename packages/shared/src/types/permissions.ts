/**
 * RBAC Permissions for Meteotrack platform.
 *
 * Farm permissions are scoped per-farm (checked against user's FarmRole on a specific farm).
 * Staff permissions are global (checked against user's StaffRole).
 *
 * Naming convention: {context}.{resource}.{action}
 */

// ---------------------------------------------------------------------------
// Farm Role (re-exported for convenience — canonical definition in auth.ts)
// ---------------------------------------------------------------------------

export type FarmRole = 'owner' | 'manager' | 'worker' | 'viewer';

// ---------------------------------------------------------------------------
// Farm-scoped permissions
// ---------------------------------------------------------------------------

export type FarmPermission =
  // Fields
  | 'farm.field.read'
  | 'farm.field.create'
  | 'farm.field.update'
  | 'farm.field.delete'
  | 'farm.field.import'
  // Treatments
  | 'farm.treatment.read'
  | 'farm.treatment.create'
  | 'farm.treatment.update'
  | 'farm.treatment.complete'
  | 'farm.treatment.cancel'
  // Inventory
  | 'farm.inventory.read'
  | 'farm.inventory.create'
  | 'farm.inventory.update'
  | 'farm.inventory.stocktake'
  // Season plans
  | 'farm.season_plan.read'
  | 'farm.season_plan.create'
  | 'farm.season_plan.update'
  // Farm settings & members
  | 'farm.settings.read'
  | 'farm.settings.update'
  | 'farm.member.read'
  | 'farm.member.invite'
  | 'farm.member.remove'
  | 'farm.member.change_role'
  // Billing
  | 'farm.billing.read'
  | 'farm.billing.update'
  // Precision Ag
  | 'farm.precision_ag.read'
  | 'farm.precision_ag.create';

// ---------------------------------------------------------------------------
// Staff permissions (not farm-scoped)
// ---------------------------------------------------------------------------

// StaffRole is canonically defined in auth.ts — imported for use in mappings only.
import type { StaffRole } from './auth';

export type StaffPermission =
  // Staff platform
  | 'staff.impersonate'
  | 'staff.users.read'
  | 'staff.users.manage'
  | 'staff.users.delete'
  | 'staff.users.role_change'
  // Sync
  | 'staff.sync.read'
  | 'staff.sync.execute'
  // Retention
  | 'staff.retention.read'
  | 'staff.retention.purge'
  // Audit
  | 'staff.audit.read'
  // CRM
  | 'crm.contact.read'
  | 'crm.contact.write'
  | 'crm.deal.read'
  | 'crm.deal.write'
  | 'crm.pipeline.read'
  | 'crm.pipeline.write'
  | 'crm.product.read'
  | 'crm.product.write'
  | 'crm.quote.read'
  | 'crm.quote.write'
  | 'crm.quote.send'
  | 'crm.activity.read'
  | 'crm.activity.write'
  | 'crm.dashboard.read'
  // Config
  | 'config.forms.read'
  | 'config.forms.write'
  | 'config.i18n.read'
  | 'config.i18n.write'
  // Finance
  | 'finance.billing.read'
  | 'finance.billing.write'
  | 'finance.invoices.read'
  | 'finance.invoices.write'
  | 'finance.reports.read'
  // Lab
  | 'lab.samples.read'
  | 'lab.samples.write'
  | 'lab.results.read'
  | 'lab.results.write'
  // Admin
  | 'admin.full_access';

export type Permission = FarmPermission | StaffPermission;

// ---------------------------------------------------------------------------
// FarmRole → FarmPermission mapping
// ---------------------------------------------------------------------------

const VIEWER_PERMISSIONS: readonly FarmPermission[] = [
  'farm.field.read',
  'farm.treatment.read',
  'farm.inventory.read',
  'farm.season_plan.read',
  'farm.precision_ag.read',
] as const;

const WORKER_PERMISSIONS: readonly FarmPermission[] = [
  ...VIEWER_PERMISSIONS,
  'farm.member.read',
  'farm.treatment.create',
  'farm.treatment.update',
  'farm.treatment.complete',
  'farm.inventory.create',
  'farm.inventory.update',
] as const;

const MANAGER_PERMISSIONS: readonly FarmPermission[] = [
  ...WORKER_PERMISSIONS,
  'farm.field.create',
  'farm.field.update',
  'farm.field.import',
  'farm.treatment.cancel',
  'farm.inventory.stocktake',
  'farm.season_plan.create',
  'farm.season_plan.update',
  'farm.settings.read',
  'farm.member.invite',
  'farm.billing.read',
  'farm.precision_ag.create',
] as const;

const OWNER_PERMISSIONS: readonly FarmPermission[] = [
  ...MANAGER_PERMISSIONS,
  'farm.field.delete',
  'farm.settings.update',
  'farm.member.remove',
  'farm.member.change_role',
  'farm.billing.update',
] as const;

export const FARM_ROLE_PERMISSIONS: Record<FarmRole, readonly FarmPermission[]> = {
  owner: OWNER_PERMISSIONS,
  manager: MANAGER_PERMISSIONS,
  worker: WORKER_PERMISSIONS,
  viewer: VIEWER_PERMISSIONS,
} as const;

// ---------------------------------------------------------------------------
// StaffRole → StaffPermission mapping
// ---------------------------------------------------------------------------

const SUPPORT_PERMISSIONS: readonly StaffPermission[] = [
  'staff.impersonate',
  'staff.users.read',
  'crm.contact.read',
  'crm.deal.read',
  'crm.pipeline.read',
  'crm.product.read',
  'crm.quote.read',
  'crm.activity.read',
  'crm.dashboard.read',
] as const;

const SALES_PERMISSIONS: readonly StaffPermission[] = [
  ...SUPPORT_PERMISSIONS,
  'crm.contact.write',
  'crm.deal.write',
  'crm.pipeline.write',
  'crm.product.write',
  'crm.quote.write',
  'crm.quote.send',
  'crm.activity.write',
] as const;

const OPS_PERMISSIONS: readonly StaffPermission[] = [
  'staff.users.read',
  'config.forms.read',
  'config.forms.write',
  'config.i18n.read',
  'config.i18n.write',
] as const;

const LAB_PERMISSIONS: readonly StaffPermission[] = [
  'staff.users.read',
  'lab.samples.read',
  'lab.samples.write',
  'lab.results.read',
  'lab.results.write',
] as const;

const FIELD_LEAD_PERMISSIONS: readonly StaffPermission[] = [
  ...OPS_PERMISSIONS,
  'staff.impersonate',
] as const;

const FINANCE_PERMISSIONS: readonly StaffPermission[] = [
  'staff.users.read',
  'finance.billing.read',
  'finance.billing.write',
  'finance.invoices.read',
  'finance.invoices.write',
  'finance.reports.read',
  'crm.dashboard.read',
  'crm.deal.read',
] as const;

const ADMIN_PERMISSIONS: readonly StaffPermission[] = [
  ...SALES_PERMISSIONS,
  ...OPS_PERMISSIONS,
  ...LAB_PERMISSIONS,
  ...FINANCE_PERMISSIONS,
  'staff.users.manage',
  'staff.users.delete',
  'staff.users.role_change',
  'staff.sync.read',
  'staff.sync.execute',
  'staff.retention.read',
  'staff.retention.purge',
  'staff.audit.read',
  'admin.full_access',
] as const;

export const STAFF_ROLE_PERMISSIONS: Record<StaffRole, readonly StaffPermission[]> = {
  admin: ADMIN_PERMISSIONS,
  sales: SALES_PERMISSIONS,
  ops: OPS_PERMISSIONS,
  lab: LAB_PERMISSIONS,
  field_lead: FIELD_LEAD_PERMISSIONS,
  finance: FINANCE_PERMISSIONS,
  support: SUPPORT_PERMISSIONS,
} as const;

// ---------------------------------------------------------------------------
// Utility functions
// ---------------------------------------------------------------------------

/** Get all farm permissions for a given farm role. */
export function getFarmPermissions(role: FarmRole): readonly FarmPermission[] {
  return FARM_ROLE_PERMISSIONS[role] ?? [];
}

/** Get all staff permissions for a given staff role. */
export function getStaffPermissions(role: StaffRole): readonly StaffPermission[] {
  return STAFF_ROLE_PERMISSIONS[role] ?? [];
}

/** Check if a farm role has a specific permission. */
export function hasFarmPermission(role: FarmRole, permission: FarmPermission): boolean {
  return FARM_ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/** Check if a staff role has a specific permission. */
export function hasStaffPermission(role: StaffRole, permission: StaffPermission): boolean {
  if (role === 'admin') return true; // admin has full access
  return STAFF_ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
