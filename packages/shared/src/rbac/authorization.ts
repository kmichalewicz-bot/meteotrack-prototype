/**
 * Pure authorization logic — no Firebase dependency.
 *
 * Backend Cloud Functions import these and wrap them with HttpsError handling.
 * Frontend hooks import these directly.
 */

import type { FarmPermission, StaffPermission, FarmRole } from '../types/permissions';
import type { StaffRole } from '../types/auth';
import { hasFarmPermission, hasStaffPermission } from '../types/permissions';

// ---------------------------------------------------------------------------
// Auth context (extracted from request.auth.token custom claims)
// ---------------------------------------------------------------------------

export interface AuthClaims {
  uid: string;
  email?: string;
  user_type?: string;
  staff_role?: string;
  farm_memberships?: Array<{
    farm_id: string;
    role: string;
    is_active?: boolean;
  }>;
}

// ---------------------------------------------------------------------------
// Authorization result types
// ---------------------------------------------------------------------------

export interface AuthorizationResult {
  authorized: boolean;
  reason?: string;
}

export interface FarmAuthContext {
  uid: string;
  farmId: string;
  farmRole: FarmRole;
}

export interface StaffAuthContext {
  uid: string;
  staffRole: StaffRole;
}

// ---------------------------------------------------------------------------
// Farm permission check
// ---------------------------------------------------------------------------

/**
 * Check if the user has a specific farm permission based on their role
 * on the specified farm.
 *
 * Returns FarmAuthContext on success or an AuthorizationResult with reason on failure.
 */
export function checkFarmPermission(
  claims: AuthClaims,
  farmId: string,
  permission: FarmPermission,
): { ok: true; context: FarmAuthContext } | { ok: false; reason: string } {
  if (!claims.uid) {
    return { ok: false, reason: 'Authentication required' };
  }

  const memberships = claims.farm_memberships ?? [];
  const membership = memberships.find(
    (m) => m.farm_id === farmId && m.is_active !== false,
  );

  if (!membership) {
    return { ok: false, reason: `No active membership on farm ${farmId}` };
  }

  const role = membership.role as FarmRole;
  if (!hasFarmPermission(role, permission)) {
    return {
      ok: false,
      reason: `Role '${role}' does not have permission '${permission}'`,
    };
  }

  return {
    ok: true,
    context: { uid: claims.uid, farmId, farmRole: role },
  };
}

// ---------------------------------------------------------------------------
// Staff permission check
// ---------------------------------------------------------------------------

/**
 * Check if the user has a specific staff permission based on their staff role.
 *
 * Returns StaffAuthContext on success or an AuthorizationResult with reason on failure.
 */
export function checkStaffPermission(
  claims: AuthClaims,
  permission: StaffPermission,
): { ok: true; context: StaffAuthContext } | { ok: false; reason: string } {
  if (!claims.uid) {
    return { ok: false, reason: 'Authentication required' };
  }

  if (claims.user_type !== 'staff') {
    return { ok: false, reason: 'Staff access required' };
  }

  const email = claims.email ?? '';
  if (!email.endsWith('@getmeteotrack.com')) {
    return { ok: false, reason: 'Staff email required (@getmeteotrack.com)' };
  }

  const staffRole = claims.staff_role as StaffRole | undefined;
  if (!staffRole) {
    return { ok: false, reason: 'Staff role not assigned' };
  }

  if (!hasStaffPermission(staffRole, permission)) {
    return {
      ok: false,
      reason: `Staff role '${staffRole}' does not have permission '${permission}'`,
    };
  }

  return {
    ok: true,
    context: { uid: claims.uid, staffRole },
  };
}

// ---------------------------------------------------------------------------
// Helpers to extract claims from Firebase CallableRequest-like objects
// ---------------------------------------------------------------------------

/**
 * Extract AuthClaims from a Firebase CallableRequest.auth structure.
 * Works with any object that has { uid, token } shape.
 */
export function extractClaims(auth: {
  uid: string;
  token: Record<string, unknown>;
} | null | undefined): AuthClaims {
  if (!auth) {
    return { uid: '' };
  }
  return {
    uid: auth.uid,
    email: auth.token.email as string | undefined,
    user_type: auth.token.user_type as string | undefined,
    staff_role: auth.token.staff_role as string | undefined,
    farm_memberships: auth.token.farm_memberships as AuthClaims['farm_memberships'],
  };
}
