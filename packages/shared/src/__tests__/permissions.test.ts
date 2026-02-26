import { describe, it, expect } from 'vitest';
import {
  getFarmPermissions,
  getStaffPermissions,
  hasFarmPermission,
  hasStaffPermission,
  FARM_ROLE_PERMISSIONS,
  STAFF_ROLE_PERMISSIONS,
  type FarmPermission,
  type FarmRole,
  type StaffRole,
} from '../types/permissions';

// ---------------------------------------------------------------------------
// getFarmPermissions
// ---------------------------------------------------------------------------

describe('getFarmPermissions', () => {
  it('returns all permissions for owner role', () => {
    const perms = getFarmPermissions('owner');
    expect(perms.length).toBeGreaterThan(0);
    expect(perms).toContain('farm.field.delete');
    expect(perms).toContain('farm.settings.update');
    expect(perms).toContain('farm.member.remove');
    expect(perms).toContain('farm.member.change_role');
    expect(perms).toContain('farm.billing.update');
  });

  it('returns read-only permissions for viewer role', () => {
    const perms = getFarmPermissions('viewer');
    for (const p of perms) {
      expect(p).toMatch(/\.read$/);
    }
  });

  it('returns worker permissions (read + create/update, no delete/settings)', () => {
    const perms = getFarmPermissions('worker');
    expect(perms).toContain('farm.treatment.create');
    expect(perms).toContain('farm.treatment.update');
    expect(perms).toContain('farm.inventory.create');
    expect(perms).not.toContain('farm.field.create');
    expect(perms).not.toContain('farm.field.delete');
    expect(perms).not.toContain('farm.settings.read');
    expect(perms).not.toContain('farm.settings.update');
  });

  it('returns manager permissions (more than worker, less than owner)', () => {
    const perms = getFarmPermissions('manager');
    expect(perms).toContain('farm.field.create');
    expect(perms).toContain('farm.field.update');
    expect(perms).toContain('farm.field.import');
    expect(perms).toContain('farm.member.invite');
    expect(perms).not.toContain('farm.field.delete');
    expect(perms).not.toContain('farm.member.remove');
    expect(perms).not.toContain('farm.member.change_role');
    expect(perms).not.toContain('farm.settings.update');
  });

  it('owner has all permissions that manager has', () => {
    const ownerPerms = getFarmPermissions('owner');
    const managerPerms = getFarmPermissions('manager');
    for (const p of managerPerms) {
      expect(ownerPerms).toContain(p);
    }
  });

  it('manager has all permissions that worker has', () => {
    const managerPerms = getFarmPermissions('manager');
    const workerPerms = getFarmPermissions('worker');
    for (const p of workerPerms) {
      expect(managerPerms).toContain(p);
    }
  });

  it('worker has all permissions that viewer has', () => {
    const workerPerms = getFarmPermissions('worker');
    const viewerPerms = getFarmPermissions('viewer');
    for (const p of viewerPerms) {
      expect(workerPerms).toContain(p);
    }
  });
});

// ---------------------------------------------------------------------------
// hasFarmPermission
// ---------------------------------------------------------------------------

describe('hasFarmPermission', () => {
  it('returns true when role has the permission', () => {
    expect(hasFarmPermission('owner', 'farm.field.delete')).toBe(true);
    expect(hasFarmPermission('manager', 'farm.field.create')).toBe(true);
    expect(hasFarmPermission('worker', 'farm.treatment.create')).toBe(true);
    expect(hasFarmPermission('viewer', 'farm.field.read')).toBe(true);
  });

  it('returns false when role lacks the permission', () => {
    expect(hasFarmPermission('viewer', 'farm.field.create')).toBe(false);
    expect(hasFarmPermission('worker', 'farm.field.delete')).toBe(false);
    expect(hasFarmPermission('manager', 'farm.member.remove')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// getStaffPermissions
// ---------------------------------------------------------------------------

describe('getStaffPermissions', () => {
  it('admin has admin.full_access', () => {
    const perms = getStaffPermissions('admin');
    expect(perms).toContain('admin.full_access');
  });

  it('sales has CRM write permissions', () => {
    const perms = getStaffPermissions('sales');
    expect(perms).toContain('crm.contact.write');
    expect(perms).toContain('crm.deal.write');
    expect(perms).toContain('staff.impersonate');
  });

  it('sales does NOT have config permissions', () => {
    const perms = getStaffPermissions('sales');
    expect(perms).not.toContain('config.forms.write');
    expect(perms).not.toContain('config.i18n.write');
  });

  it('ops has config permissions but not CRM write', () => {
    const perms = getStaffPermissions('ops');
    expect(perms).toContain('config.forms.write');
    expect(perms).toContain('config.i18n.write');
    expect(perms).not.toContain('crm.contact.write');
  });

  it('support has CRM read but not write', () => {
    const perms = getStaffPermissions('support');
    expect(perms).toContain('crm.contact.read');
    expect(perms).toContain('staff.impersonate');
    expect(perms).not.toContain('crm.contact.write');
  });

  it('lab has lab permissions but not CRM write', () => {
    const perms = getStaffPermissions('lab');
    expect(perms).toContain('lab.samples.read');
    expect(perms).toContain('lab.samples.write');
    expect(perms).toContain('lab.results.read');
    expect(perms).toContain('lab.results.write');
    expect(perms).toContain('staff.users.read');
    expect(perms).not.toContain('crm.contact.write');
    expect(perms).not.toContain('staff.impersonate');
  });

  it('field_lead has ops + impersonate', () => {
    const perms = getStaffPermissions('field_lead');
    expect(perms).toContain('config.forms.read');
    expect(perms).toContain('config.forms.write');
    expect(perms).toContain('staff.impersonate');
    expect(perms).toContain('staff.users.read');
    expect(perms).not.toContain('crm.contact.write');
  });

  it('finance has finance + limited CRM read', () => {
    const perms = getStaffPermissions('finance');
    expect(perms).toContain('finance.billing.read');
    expect(perms).toContain('finance.billing.write');
    expect(perms).toContain('finance.invoices.read');
    expect(perms).toContain('finance.invoices.write');
    expect(perms).toContain('finance.reports.read');
    expect(perms).toContain('crm.dashboard.read');
    expect(perms).toContain('crm.deal.read');
    expect(perms).not.toContain('crm.contact.write');
    expect(perms).not.toContain('staff.impersonate');
  });
});

// ---------------------------------------------------------------------------
// hasStaffPermission
// ---------------------------------------------------------------------------

describe('hasStaffPermission', () => {
  it('admin has every permission (full access)', () => {
    expect(hasStaffPermission('admin', 'crm.contact.write')).toBe(true);
    expect(hasStaffPermission('admin', 'config.forms.write')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.users.manage')).toBe(true);
    expect(hasStaffPermission('admin', 'admin.full_access')).toBe(true);
  });

  it('sales does not have config.forms.write', () => {
    expect(hasStaffPermission('sales', 'config.forms.write')).toBe(false);
  });

  it('ops does not have crm.contact.write', () => {
    expect(hasStaffPermission('ops', 'crm.contact.write')).toBe(false);
  });

  it('support does not have crm.deal.write', () => {
    expect(hasStaffPermission('support', 'crm.deal.write')).toBe(false);
  });

  it('lab has lab.samples.write but not staff.impersonate', () => {
    expect(hasStaffPermission('lab', 'lab.samples.write')).toBe(true);
    expect(hasStaffPermission('lab', 'staff.impersonate')).toBe(false);
  });

  it('field_lead has staff.impersonate and config.forms.write', () => {
    expect(hasStaffPermission('field_lead', 'staff.impersonate')).toBe(true);
    expect(hasStaffPermission('field_lead', 'config.forms.write')).toBe(true);
  });

  it('finance has finance permissions but not admin.full_access', () => {
    expect(hasStaffPermission('finance', 'finance.billing.write')).toBe(true);
    expect(hasStaffPermission('finance', 'finance.reports.read')).toBe(true);
    expect(hasStaffPermission('finance', 'admin.full_access')).toBe(false);
  });

  it('admin has new admin-specific permissions', () => {
    expect(hasStaffPermission('admin', 'staff.users.delete')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.users.role_change')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.sync.read')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.sync.execute')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.retention.read')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.retention.purge')).toBe(true);
    expect(hasStaffPermission('admin', 'staff.audit.read')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Role hierarchy integrity
// ---------------------------------------------------------------------------

describe('role hierarchy', () => {
  const farmRoles: FarmRole[] = ['viewer', 'worker', 'manager', 'owner'];

  it('each farm role has more or equal permissions than the previous', () => {
    for (let i = 1; i < farmRoles.length; i++) {
      const prevPerms = getFarmPermissions(farmRoles[i - 1]);
      const currPerms = getFarmPermissions(farmRoles[i]);
      expect(currPerms.length).toBeGreaterThanOrEqual(prevPerms.length);
      for (const p of prevPerms) {
        expect(currPerms).toContain(p);
      }
    }
  });
});
