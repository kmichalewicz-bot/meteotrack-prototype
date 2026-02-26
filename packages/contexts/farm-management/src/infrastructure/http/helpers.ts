import { HttpsError, onCall } from 'firebase-functions/v2/https';
import type { CallableRequest, CallableOptions } from 'firebase-functions/v2/https';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { AccountId } from '@meteotrack/shared-kernel';
import { createAccountId } from '@meteotrack/shared-kernel';
import type { FarmPermission } from '@meteotrack/shared';
import { checkFarmPermission, extractClaims, type FarmAuthContext } from '@meteotrack/shared';
export { mapDomainError } from './errorMappers';

const DEFAULT_FUNCTION_OPTIONS: CallableOptions = {
  region: 'europe-west1',
};

export function createFunction(
  handler: (request: CallableRequest) => Promise<any>,
  options?: Partial<CallableOptions>,
) {
  return onCall({ ...DEFAULT_FUNCTION_OPTIONS, ...options }, handler);
}

export function requireAuth(request: CallableRequest): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  return request.auth.uid;
}

// Uses account_id custom claim, staff/team override (__account_id), or falls back to uid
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

  const accountId = (request.auth!.token.account_id as string) ?? uid;
  return createAccountId(accountId);
}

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

export function getDb() {
  if (getApps().length === 0) {
    initializeApp();
  }
  return getFirestore();
}
