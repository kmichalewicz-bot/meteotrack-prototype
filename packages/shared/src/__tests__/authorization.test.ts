import { describe, it, expect } from 'vitest';
import {
  checkFarmPermission,
  checkStaffPermission,
  extractClaims,
  type AuthClaims,
} from '../rbac/authorization';

// ---------------------------------------------------------------------------
// checkFarmPermission
// ---------------------------------------------------------------------------

describe('checkFarmPermission', () => {
  const baseClaims: AuthClaims = {
    uid: 'user-1',
    email: 'jan@example.com',
    user_type: 'farmer',
    farm_memberships: [
      { farm_id: 'farm-1', role: 'owner', is_active: true },
      { farm_id: 'farm-2', role: 'viewer', is_active: true },
      { farm_id: 'farm-3', role: 'worker', is_active: false },
    ],
  };

  it('allows owner to delete fields', () => {
    const result = checkFarmPermission(baseClaims, 'farm-1', 'farm.field.delete');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.context.uid).toBe('user-1');
      expect(result.context.farmId).toBe('farm-1');
      expect(result.context.farmRole).toBe('owner');
    }
  });

  it('denies viewer from creating fields', () => {
    const result = checkFarmPermission(baseClaims, 'farm-2', 'farm.field.create');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("'viewer'");
      expect(result.reason).toContain('farm.field.create');
    }
  });

  it('denies access to farm with no membership', () => {
    const result = checkFarmPermission(baseClaims, 'farm-999', 'farm.field.read');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('No active membership');
    }
  });

  it('denies access to farm with inactive membership', () => {
    const result = checkFarmPermission(baseClaims, 'farm-3', 'farm.field.read');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('No active membership');
    }
  });

  it('denies when uid is empty (unauthenticated)', () => {
    const result = checkFarmPermission({ uid: '' }, 'farm-1', 'farm.field.read');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('Authentication required');
    }
  });

  it('handles missing farm_memberships gracefully', () => {
    const claims: AuthClaims = { uid: 'user-1' };
    const result = checkFarmPermission(claims, 'farm-1', 'farm.field.read');
    expect(result.ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// checkStaffPermission
// ---------------------------------------------------------------------------

describe('checkStaffPermission', () => {
  const adminClaims: AuthClaims = {
    uid: 'staff-1',
    email: 'admin@getmeteotrack.com',
    user_type: 'staff',
    staff_role: 'admin',
  };

  const salesClaims: AuthClaims = {
    uid: 'staff-2',
    email: 'sales@getmeteotrack.com',
    user_type: 'staff',
    staff_role: 'sales',
  };

  it('allows admin to access everything', () => {
    const result = checkStaffPermission(adminClaims, 'admin.full_access');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.context.staffRole).toBe('admin');
    }
  });

  it('allows sales to write CRM contacts', () => {
    const result = checkStaffPermission(salesClaims, 'crm.contact.write');
    expect(result.ok).toBe(true);
  });

  it('denies sales from writing config', () => {
    const result = checkStaffPermission(salesClaims, 'config.forms.write');
    expect(result.ok).toBe(false);
  });

  it('denies non-staff user', () => {
    const farmerClaims: AuthClaims = {
      uid: 'farmer-1',
      email: 'jan@farm.pl',
      user_type: 'farmer',
    };
    const result = checkStaffPermission(farmerClaims, 'crm.contact.read');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('Staff access required');
    }
  });

  it('denies staff with wrong email domain', () => {
    const claims: AuthClaims = {
      uid: 'staff-3',
      email: 'hacker@evil.com',
      user_type: 'staff',
      staff_role: 'admin',
    };
    const result = checkStaffPermission(claims, 'admin.full_access');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('@getmeteotrack.com');
    }
  });

  it('denies staff without assigned role', () => {
    const claims: AuthClaims = {
      uid: 'staff-4',
      email: 'new@getmeteotrack.com',
      user_type: 'staff',
    };
    const result = checkStaffPermission(claims, 'crm.contact.read');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('Staff role not assigned');
    }
  });

  it('denies unauthenticated requests', () => {
    const result = checkStaffPermission({ uid: '' }, 'crm.contact.read');
    expect(result.ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// extractClaims
// ---------------------------------------------------------------------------

describe('extractClaims', () => {
  it('extracts claims from Firebase-like auth object', () => {
    const auth = {
      uid: 'user-1',
      token: {
        email: 'jan@example.com',
        user_type: 'farmer',
        staff_role: undefined,
        farm_memberships: [{ farm_id: 'farm-1', role: 'owner' }],
      },
    };
    const claims = extractClaims(auth);
    expect(claims.uid).toBe('user-1');
    expect(claims.email).toBe('jan@example.com');
    expect(claims.user_type).toBe('farmer');
    expect(claims.farm_memberships).toHaveLength(1);
  });

  it('returns empty claims for null auth', () => {
    const claims = extractClaims(null);
    expect(claims.uid).toBe('');
    expect(claims.email).toBeUndefined();
  });

  it('returns empty claims for undefined auth', () => {
    const claims = extractClaims(undefined);
    expect(claims.uid).toBe('');
  });
});
