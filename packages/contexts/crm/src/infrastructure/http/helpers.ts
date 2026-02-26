import { HttpsError, onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import type { UserId } from '@meteotrack/shared-kernel';
import { createUserId, DomainError, EntityNotFoundError } from '@meteotrack/shared-kernel';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims, type StaffAuthContext } from '@meteotrack/shared';

/**
 * Require authenticated staff user with @getmeteotrack.com email.
 * Returns the UserId of the authenticated staff member.
 *
 * @deprecated Use {@link requireStaffPermission} for granular RBAC checks.
 */
export function requireStaffCrm(request: CallableRequest): UserId {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }

  const claims = request.auth.token;
  const email = claims.email as string | undefined;
  const userType = claims.user_type as string | undefined;

  if (userType !== 'staff') {
    throw new HttpsError('permission-denied', 'CRM access requires staff role');
  }

  if (!email || !email.endsWith('@getmeteotrack.com')) {
    throw new HttpsError('permission-denied', 'CRM access requires @getmeteotrack.com email');
  }

  return createUserId(request.auth.uid);
}

/**
 * Require authenticated staff user with a specific RBAC permission.
 * Returns the StaffAuthContext along with the userId.
 */
export function requireStaffPermission(
  request: CallableRequest,
  permission: StaffPermission,
): StaffAuthContext & { userId: UserId } {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const claims = extractClaims(request.auth);
  const result = checkStaffPermission(claims, permission);
  if (!result.ok) {
    throw new HttpsError('permission-denied', result.reason);
  }
  return { ...result.context, userId: createUserId(request.auth.uid) };
}

/**
 * Get a shared Firestore instance.
 */
export function getDb() {
  return getFirestore();
}

/**
 * Map CRM domain errors to appropriate HttpsError codes.
 */
export function mapCrmError(err: unknown): never {
  if (err instanceof EntityNotFoundError) {
    throw new HttpsError('not-found', err.message, { code: err.code });
  }

  if (err instanceof DomainError) {
    throw new HttpsError('invalid-argument', err.message, { code: err.code });
  }

  if (err instanceof HttpsError) {
    throw err;
  }

  if (err instanceof Error) {
    throw new HttpsError('internal', err.message);
  }

  throw new HttpsError('internal', 'Unknown error');
}

/**
 * Helper to create callable functions with consistent configuration.
 * Wraps the handler in onCall with standard region setting.
 */
export function createFunction<TResponse>(
  handler: (request: CallableRequest) => Promise<TResponse>,
) {
  return onCall({ region: 'europe-west1' }, handler);
}
