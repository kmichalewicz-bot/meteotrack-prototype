import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims } from '@meteotrack/shared';

function requireStaffPermission(request: CallableRequest, permission: StaffPermission): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const claims = extractClaims(request.auth);
  const result = checkStaffPermission(claims, permission);
  if (!result.ok) {
    throw new HttpsError('permission-denied', result.reason);
  }
  return request.auth.uid;
}

interface ListUsersRequest {
  search?: string;
  limit?: number;
  offset?: number;
}

interface UserSummary {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  farm_memberships: Array<{
    farm_id: string;
    farm_name: string;
    role: string;
  }>;
}

/**
 * List non-staff users for the account switcher.
 * Requires staff authentication with @getmeteotrack.com email.
 */
export const listUsersForStaff = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ users: UserSummary[]; total: number }> => {
    requireStaffPermission(request, 'staff.users.read');

    const { search, limit = 20, offset = 0 } = (request.data ?? {}) as ListUsersRequest;
    const db = getFirestore();

    const clampedLimit = Math.min(Math.max(limit, 1), 50);

    let query = db.collection('users')
      .where('user_type', 'in', ['farmer', 'advisor', 'company', 'partner', 'family'])
      .where('account_status', '==', 'active')
      .orderBy('display_name')
      .limit(clampedLimit + offset);

    const snapshot = await query.get();

    let docs = snapshot.docs.slice(offset, offset + clampedLimit);

    if (search && search.trim().length > 0) {
      const term = search.toLowerCase().trim();
      docs = snapshot.docs.filter((doc) => {
        const data = doc.data();
        const name = (data.display_name || '').toLowerCase();
        const email = (data.email || '').toLowerCase();
        return name.includes(term) || email.includes(term);
      }).slice(0, clampedLimit);
    }

    const users: UserSummary[] = docs.map((doc) => {
      const data = doc.data();
      return {
        uid: doc.id,
        display_name: data.display_name ?? '',
        email: data.email ?? '',
        user_type: data.user_type ?? 'farmer',
        farm_memberships: (data.farm_memberships ?? []).map((m: Record<string, unknown>) => ({
          farm_id: m.farm_id ?? '',
          farm_name: m.farm_name ?? '',
          role: m.role ?? 'viewer',
        })),
      };
    });

    return { users, total: users.length };
  },
);

interface ClientAccountData {
  user: UserSummary;
  farms: Array<Record<string, unknown>>;
  fields: Array<Record<string, unknown>>;
}

/**
 * Get a client's account data for staff impersonation (read-only view).
 * Logs the impersonation event to audit log.
 */
export const getClientAccountForStaff = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<ClientAccountData> => {
    const staffUid = requireStaffPermission(request, 'staff.impersonate');

    const { clientUid } = (request.data ?? {}) as { clientUid?: string };
    if (!clientUid || typeof clientUid !== 'string') {
      throw new HttpsError('invalid-argument', 'clientUid is required');
    }

    const db = getFirestore();

    // 1. Get client user document
    const userDoc = await db.collection('users').doc(clientUid).get();
    if (!userDoc.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data()!;
    if (userData.user_type === 'staff') {
      throw new HttpsError('permission-denied', 'Cannot impersonate staff users');
    }

    // 2. Get client's farms
    const farmsSnap = await db.collection(`accounts/${clientUid}/farms`)
      .where('status', '==', 'active')
      .get();

    // 3. Get client's fields
    const fieldsSnap = await db.collection(`accounts/${clientUid}/fields`)
      .where('status', '==', 'active')
      .get();

    // 4. Log impersonation event
    await db.collection('audit_logs').add({
      uid: staffUid,
      event_type: 'impersonation_start',
      target_uid: clientUid,
      ip_address: request.rawRequest?.ip ?? 'unknown',
      user_agent: request.rawRequest?.headers?.['user-agent'] ?? 'unknown',
      created_at: new Date(),
    });

    const user: UserSummary = {
      uid: userDoc.id,
      display_name: userData.display_name ?? '',
      email: userData.email ?? '',
      user_type: userData.user_type ?? 'farmer',
      farm_memberships: (userData.farm_memberships ?? []).map((m: Record<string, unknown>) => ({
        farm_id: (m.farm_id as string) ?? '',
        farm_name: (m.farm_name as string) ?? '',
        role: (m.role as string) ?? 'viewer',
      })),
    };

    return {
      user,
      farms: farmsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      fields: fieldsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  },
);
