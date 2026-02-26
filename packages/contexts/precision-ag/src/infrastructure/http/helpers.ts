import { HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { AccountId } from '@meteotrack/shared-kernel';
import { createAccountId, DomainError } from '@meteotrack/shared-kernel';
import type { FarmPermission } from '@meteotrack/shared';
import { checkFarmPermission, extractClaims, type FarmAuthContext } from '@meteotrack/shared';
import { PlanNotFoundError, UnsupportedCropError, UnsupportedLabMethodError, InvalidSoilSampleError } from '../../domain/errors';

export function requireAuth(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  return request.auth.uid;
}

/**
 * Require authenticated user with a specific farm-scoped RBAC permission.
 * Returns the FarmAuthContext including uid and farmRole.
 */
export function requireFarmPermission(
  request: CallableRequest,
  farmId: string,
  permission: FarmPermission,
): FarmAuthContext {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const claims = extractClaims(request.auth);
  const result = checkFarmPermission(claims, farmId, permission);
  if (!result.ok) {
    throw new HttpsError('permission-denied', result.reason);
  }
  return result.context;
}

export function resolveAccountId(request: CallableRequest): AccountId {
  const uid = requireAuth(request);
  const accountOverride = request.data?.__account_id as string | undefined;

  if (accountOverride) {
    // Staff impersonation — trusted
    if (request.auth!.token.user_type === 'staff') {
      return createAccountId(accountOverride);
    }
    // Team member cross-account access — verify via custom claim
    const teamAccounts = (request.auth!.token.team_accounts as string[]) ?? [];
    if (Array.isArray(teamAccounts) && teamAccounts.includes(accountOverride)) {
      return createAccountId(accountOverride);
    }
  }

  const claims = request.auth!.token;
  const accountId = (claims.account_id as string) ?? uid;
  return createAccountId(accountId);
}

export function getDb() {
  if (getApps().length === 0) initializeApp();
  return getFirestore();
}

export function mapDomainError(err: unknown): never {
  if (err instanceof PlanNotFoundError) throw new HttpsError('not-found', err.message, { code: err.code });
  if (err instanceof UnsupportedCropError || err instanceof UnsupportedLabMethodError) throw new HttpsError('invalid-argument', err.message, { code: err.code });
  if (err instanceof InvalidSoilSampleError) throw new HttpsError('invalid-argument', err.message, { code: err.code });
  if (err instanceof DomainError) throw new HttpsError('invalid-argument', err.message, { code: err.code });
  if (err instanceof Error) throw new HttpsError('internal', err.message);
  throw new HttpsError('internal', 'Unknown error');
}
