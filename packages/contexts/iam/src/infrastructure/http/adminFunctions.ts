import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { FieldValue } from 'firebase-admin/firestore';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims } from '@meteotrack/shared';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';

const workosApiKey = defineString('WORKOS_API_KEY');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Explicitly serialize Firestore Timestamp to plain { seconds, nanoseconds } object.
 * Handles native Firestore Timestamps (_seconds), callable serialization, and Date objects.
 */
function toTimestamp(ts: unknown): { seconds: number; nanoseconds: number } | null {
  if (!ts) return null;
  if (typeof ts !== 'object' || ts === null) return null;
  const obj = ts as Record<string, unknown>;
  // Native Firestore Timestamp with toMillis()
  if (typeof (obj as { toMillis?: unknown }).toMillis === 'function') {
    const millis = (obj as { toMillis: () => number }).toMillis();
    return { seconds: Math.floor(millis / 1000), nanoseconds: (millis % 1000) * 1_000_000 };
  }
  // Firestore Timestamp with _seconds (internal representation)
  if (typeof obj._seconds === 'number') {
    return { seconds: obj._seconds as number, nanoseconds: (obj._nanoseconds as number) ?? 0 };
  }
  // Already plain { seconds, nanoseconds }
  if (typeof obj.seconds === 'number') {
    return { seconds: obj.seconds as number, nanoseconds: (obj.nanoseconds as number) ?? 0 };
  }
  return null;
}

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

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface AdminListUsersRequest {
  user_type?: string;
  account_status?: string;
  verification_level?: string;
  staff_role?: string;
  search?: string;
  limit?: number;
  cursor?: string;        // last doc uid for cursor pagination
  sort_by?: string;       // 'display_name' | 'created_at' | 'last_login_at'
  sort_dir?: 'asc' | 'desc';
}

interface AdminUserSummary {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  account_status: string;
  verification_level: string;
  staff_role: string | null;
  last_login_at: { seconds: number; nanoseconds: number } | null;
  created_at: { seconds: number; nanoseconds: number } | null;
  farm_memberships: Array<{
    farm_id: string;
    farm_name: string;
    role: string;
  }>;
}

interface AdminUserDetail extends AdminUserSummary {
  phone: string | null;
  phone_verified: boolean;
  auth_method: string;
  mfa_enabled: boolean;
  photo_url: string | null;
  partner_type: string | null;
  updated_at: { seconds: number; nanoseconds: number } | null;
  workos_user_id: string | null;
  deletion_requested_at: { seconds: number; nanoseconds: number } | null;
  deletion_requested_by: string | null;
  anonymized_at: { seconds: number; nanoseconds: number } | null;
  retention_policy: {
    user_type_at_deletion: string;
    min_retention_until: { seconds: number; nanoseconds: number };
    legal_basis: string;
    eligible_for_purge: boolean;
  } | null;
  employment_info: {
    hire_date: { seconds: number; nanoseconds: number } | null;
    termination_date: { seconds: number; nanoseconds: number } | null;
    contract_type: string;
  } | null;
  sync_status: {
    workos_user_id: string | null;
    firebase_auth_exists: boolean;
    firestore_exists: boolean;
    workos_exists: boolean;
    sync_status: string;
    last_checked_at: { seconds: number; nanoseconds: number } | null;
    mismatch_details: string[];
  } | null;
}

// ---------------------------------------------------------------------------
// adminListAllUsers
// ---------------------------------------------------------------------------

/**
 * List all platform users with filters and cursor-based pagination.
 * Requires staff.users.read permission.
 */
export const adminListAllUsers = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{
    users: AdminUserSummary[];
    next_cursor: string | null;
    total_estimate: number;
  }> => {
    requireStaffPermission(request, 'staff.users.read');

    const {
      user_type,
      account_status,
      staff_role,
      search,
      limit = 25,
      cursor,
      sort_by = 'display_name',
      sort_dir = 'asc',
    } = (request.data ?? {}) as AdminListUsersRequest;

    const db = getFirestore();
    const clampedLimit = Math.min(Math.max(limit, 1), 100);

    // Build Firestore query — composite filters
    let query = db.collection('users').orderBy(sort_by, sort_dir);

    // Apply filters (Firestore supports one inequality per query, so we use equality where possible)
    if (user_type) {
      query = query.where('user_type', '==', user_type);
    }
    if (account_status) {
      query = query.where('account_status', '==', account_status);
    }
    if (staff_role) {
      query = query.where('staff_role', '==', staff_role);
    }

    // Cursor-based pagination
    if (cursor) {
      const cursorDoc = await db.collection('users').doc(cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    // Fetch one extra to determine if there's a next page
    const snapshot = await query.limit(clampedLimit + 1).get();

    let docs = snapshot.docs;
    let nextCursor: string | null = null;

    if (docs.length > clampedLimit) {
      nextCursor = docs[clampedLimit - 1].id;
      docs = docs.slice(0, clampedLimit);
    }

    // Client-side search filter (Firestore doesn't support full-text search)
    if (search && search.trim().length > 0) {
      const term = search.toLowerCase().trim();
      docs = docs.filter((doc) => {
        const data = doc.data();
        const name = (data.display_name || '').toLowerCase();
        const email = (data.email || '').toLowerCase();
        return name.includes(term) || email.includes(term);
      });
    }

    // Deduplicate by email — keep the doc with the most recent last_login_at
    const emailSeen = new Map<string, FirebaseFirestore.QueryDocumentSnapshot>();
    const deduped: FirebaseFirestore.QueryDocumentSnapshot[] = [];
    for (const doc of docs) {
      const email = (doc.data().email ?? '').toLowerCase();
      if (!email) { deduped.push(doc); continue; }
      const existing = emailSeen.get(email);
      if (!existing) {
        emailSeen.set(email, doc);
        deduped.push(doc);
      } else {
        // Keep the one with more recent login
        const existingLogin = toTimestamp(existing.data().last_login_at);
        const newLogin = toTimestamp(doc.data().last_login_at);
        if ((newLogin?.seconds ?? 0) > (existingLogin?.seconds ?? 0)) {
          const idx = deduped.indexOf(existing);
          if (idx >= 0) deduped[idx] = doc;
          emailSeen.set(email, doc);
        }
      }
    }

    const users: AdminUserSummary[] = deduped.map((doc) => {
      const d = doc.data();
      return {
        uid: doc.id,
        display_name: d.display_name ?? '',
        email: d.email ?? '',
        user_type: d.user_type ?? 'farmer',
        account_status: d.account_status ?? 'active',
        verification_level: d.verification_level ?? 'basic',
        staff_role: d.staff_role ?? null,
        last_login_at: toTimestamp(d.last_login_at),
        created_at: toTimestamp(d.created_at),
        farm_memberships: (d.farm_memberships ?? []).map((m: Record<string, unknown>) => ({
          farm_id: (m.farm_id as string) ?? '',
          farm_name: (m.farm_name as string) ?? '',
          role: (m.role as string) ?? 'viewer',
        })),
      };
    });

    return {
      users,
      next_cursor: nextCursor,
      total_estimate: users.length,
    };
  },
);

// ---------------------------------------------------------------------------
// adminGetUserDetail
// ---------------------------------------------------------------------------

/**
 * Get full user detail including sync status and retention info.
 * Requires staff.users.read permission.
 */
export const adminGetUserDetail = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ user: AdminUserDetail }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.read');

    const { uid } = (request.data ?? {}) as { uid?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }

    const db = getFirestore();

    // Fetch user doc and sync status in parallel
    const [userDoc, syncDoc] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('user_sync_status').doc(uid).get(),
    ]);

    if (!userDoc.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const d = userDoc.data()!;
    const syncData = syncDoc.exists ? syncDoc.data()! : null;

    // Log admin access to audit
    await db.collection('audit_logs').add({
      uid: staffUid,
      event_type: 'admin_user_detail_viewed',
      target_uid: uid,
      ip_address: request.rawRequest?.ip ?? 'unknown',
      user_agent: request.rawRequest?.headers?.['user-agent'] ?? 'unknown',
      created_at: new Date(),
    });

    const retPolicy = d.retention_policy
      ? {
          user_type_at_deletion: (d.retention_policy.user_type_at_deletion as string) ?? '',
          min_retention_until: toTimestamp(d.retention_policy.min_retention_until) ?? { seconds: 0, nanoseconds: 0 },
          legal_basis: (d.retention_policy.legal_basis as string) ?? '',
          eligible_for_purge: (d.retention_policy.eligible_for_purge as boolean) ?? false,
        }
      : null;

    const empInfo = d.employment_info
      ? {
          hire_date: toTimestamp(d.employment_info.hire_date),
          termination_date: toTimestamp(d.employment_info.termination_date),
          contract_type: (d.employment_info.contract_type as string) ?? 'employment',
        }
      : null;

    const user: AdminUserDetail = {
      uid: userDoc.id,
      display_name: d.display_name ?? '',
      email: d.email ?? '',
      user_type: d.user_type ?? 'farmer',
      account_status: d.account_status ?? 'active',
      verification_level: d.verification_level ?? 'basic',
      staff_role: d.staff_role ?? null,
      phone: d.phone ?? null,
      phone_verified: d.phone_verified ?? false,
      auth_method: d.auth_method ?? 'magic_link',
      mfa_enabled: d.mfa_enabled ?? false,
      photo_url: d.photo_url ?? null,
      partner_type: d.partner_type ?? null,
      last_login_at: toTimestamp(d.last_login_at),
      created_at: toTimestamp(d.created_at),
      updated_at: toTimestamp(d.updated_at),
      workos_user_id: d.workos_user_id ?? null,
      deletion_requested_at: toTimestamp(d.deletion_requested_at),
      deletion_requested_by: d.deletion_requested_by ?? null,
      anonymized_at: toTimestamp(d.anonymized_at),
      retention_policy: retPolicy,
      employment_info: empInfo,
      farm_memberships: (d.farm_memberships ?? []).map((m: Record<string, unknown>) => ({
        farm_id: (m.farm_id as string) ?? '',
        farm_name: (m.farm_name as string) ?? '',
        role: (m.role as string) ?? 'viewer',
      })),
      sync_status: syncData
        ? {
            workos_user_id: (syncData.workos_user_id as string) ?? null,
            firebase_auth_exists: (syncData.firebase_auth_exists as boolean) ?? false,
            firestore_exists: (syncData.firestore_exists as boolean) ?? true,
            workos_exists: (syncData.workos_exists as boolean) ?? false,
            sync_status: (syncData.sync_status as string) ?? 'unknown',
            last_checked_at: toTimestamp(syncData.last_checked_at),
            mismatch_details: (syncData.mismatch_details as string[]) ?? [],
          }
        : null,
    };

    return { user };
  },
);

// ---------------------------------------------------------------------------
// Audit helper
// ---------------------------------------------------------------------------

async function auditLog(
  db: FirebaseFirestore.Firestore,
  staffUid: string,
  eventType: string,
  targetUid: string,
  request: CallableRequest,
  metadata?: Record<string, unknown>,
) {
  await db.collection('audit_logs').add({
    uid: staffUid,
    event_type: eventType,
    target_uid: targetUid,
    ip_address: request.rawRequest?.ip ?? 'unknown',
    user_agent: request.rawRequest?.headers?.['user-agent'] ?? 'unknown',
    metadata,
    created_at: new Date(),
  });
}

// ---------------------------------------------------------------------------
// adminSuspendUser — toggle suspend / reactivate
// ---------------------------------------------------------------------------

export const adminSuspendUser = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean; new_status: string }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.manage');

    const { uid, action } = (request.data ?? {}) as { uid?: string; action?: 'suspend' | 'reactivate' };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }
    if (action !== 'suspend' && action !== 'reactivate') {
      throw new HttpsError('invalid-argument', 'action must be "suspend" or "reactivate"');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const currentStatus = userDoc.data()!.account_status;

    if (action === 'suspend') {
      if (currentStatus !== 'active') {
        throw new HttpsError('failed-precondition', 'Can only suspend active accounts');
      }
      await userRef.update({
        account_status: 'suspended',
        updated_at: FieldValue.serverTimestamp(),
      });
      try { await getAuth().updateUser(uid, { disabled: true }); } catch { /* noop */ }
    } else {
      if (currentStatus !== 'suspended') {
        throw new HttpsError('failed-precondition', 'Can only reactivate suspended accounts');
      }
      await userRef.update({
        account_status: 'active',
        updated_at: FieldValue.serverTimestamp(),
      });
      try { await getAuth().updateUser(uid, { disabled: false }); } catch { /* noop */ }
    }

    const eventType = action === 'suspend' ? 'user_suspended_by_admin' : 'user_reactivated_by_admin';
    await auditLog(db, staffUid, eventType, uid, request);

    return { success: true, new_status: action === 'suspend' ? 'suspended' : 'active' };
  },
);

// ---------------------------------------------------------------------------
// adminUpdateUser — edit display_name, user_type
// ---------------------------------------------------------------------------

export const adminUpdateUser = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.manage');

    const { uid, display_name, user_type } = (request.data ?? {}) as {
      uid?: string;
      display_name?: string;
      user_type?: string;
    };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }

    const validUserTypes = ['farmer', 'advisor', 'company', 'partner', 'staff', 'family'];
    if (user_type && !validUserTypes.includes(user_type)) {
      throw new HttpsError('invalid-argument', `Invalid user_type: ${user_type}`);
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const updates: Record<string, unknown> = {
      updated_at: FieldValue.serverTimestamp(),
    };
    if (display_name !== undefined) updates.display_name = display_name;
    if (user_type !== undefined) updates.user_type = user_type;

    await userRef.update(updates);
    await auditLog(db, staffUid, 'profile_updated', uid, request, { display_name, user_type });

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// adminChangeStaffRole — change staff_role (admin only)
// ---------------------------------------------------------------------------

export const adminChangeStaffRole = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.role_change');

    const { uid, new_role } = (request.data ?? {}) as { uid?: string; new_role?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }

    const validRoles = ['support', 'sales', 'ops', 'lab', 'field_lead', 'finance', 'admin'];
    if (!new_role || !validRoles.includes(new_role)) {
      throw new HttpsError('invalid-argument', `Invalid staff role: ${new_role}`);
    }

    // Prevent self-demotion from admin
    if (uid === staffUid && new_role !== 'admin') {
      throw new HttpsError('failed-precondition', 'Cannot change your own admin role');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const userData = userDoc.data()!;
    if (userData.user_type !== 'staff') {
      throw new HttpsError('failed-precondition', 'User is not a staff member');
    }

    const previousRole = userData.staff_role;

    await userRef.update({
      staff_role: new_role,
      updated_at: FieldValue.serverTimestamp(),
    });

    // Force token refresh so custom claims update
    try { await getAuth().revokeRefreshTokens(uid); } catch { /* noop */ }

    await auditLog(db, staffUid, 'staff_role_changed', uid, request, {
      previous_role: previousRole,
      new_role,
    });

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// adminDeleteUser — initiate deletion (any user type)
// ---------------------------------------------------------------------------

export const adminDeleteUser = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean; phase: string }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.delete');

    const { uid } = (request.data ?? {}) as { uid?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }
    if (uid === staffUid) {
      throw new HttpsError('failed-precondition', 'Cannot delete your own account via admin panel');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const currentStatus = userDoc.data()!.account_status;
    if (currentStatus === 'pending_deletion' || currentStatus === 'anonymized' || currentStatus === 'deleted') {
      throw new HttpsError('failed-precondition', `Account is already ${currentStatus}`);
    }

    const isStaff = userDoc.data()!.user_type === 'staff';
    const eventType = isStaff ? 'staff_offboarding_initiated' : 'account_deleted';

    await userRef.update({
      account_status: 'pending_deletion',
      deletion_requested_at: FieldValue.serverTimestamp(),
      deletion_requested_by: staffUid,
      updated_at: FieldValue.serverTimestamp(),
    });

    // Disable Firebase Auth login
    try { await getAuth().updateUser(uid, { disabled: true }); } catch { /* noop */ }

    // Disable WorkOS user (doc ID is often the WorkOS user ID)
    try {
      const authProvider = new WorkOSAuthProvider(workosApiKey.value(), getAuth());
      const workosUserId = userDoc.data()!.workos_user_id ?? uid;
      await authProvider.deleteWorkOSUser(workosUserId);
    } catch { /* WorkOS user may not exist */ }

    await auditLog(db, staffUid, eventType, uid, request);

    return { success: true, phase: 'pending_deletion' };
  },
);

// ---------------------------------------------------------------------------
// adminForceAnonymize — force anonymization (skips pending_deletion wait)
// ---------------------------------------------------------------------------

const ANON_DISPLAY_NAME = 'Usunięty użytkownik';

export const adminForceAnonymize = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean; phase: string }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.delete');

    const { uid } = (request.data ?? {}) as { uid?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }
    if (uid === staffUid) {
      throw new HttpsError('failed-precondition', 'Cannot anonymize your own account');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const userData = userDoc.data()!;
    if (userData.account_status === 'anonymized' || userData.account_status === 'deleted') {
      throw new HttpsError('failed-precondition', `Account is already ${userData.account_status}`);
    }

    // Determine retention policy based on user_type
    const userType = userData.user_type as string;
    const now = new Date();
    let retentionYears = 6; // default: farmer — 6 years (Art. 118 KC)
    let legalBasis = 'Art. 118 Kodeks Cywilny (6 lat — roszczenia ogólne)';

    if (userType === 'staff') {
      const contractType = userData.employment_info?.contract_type;
      if (contractType === 'b2b') {
        retentionYears = 5;
        legalBasis = 'Art. 86+70 Ordynacja Podatkowa (5 lat — kontrahent B2B)';
      } else {
        retentionYears = 10;
        legalBasis = 'Art. 94 pkt 9b Kodeks Pracy (10 lat — pracownik UoP)';
      }
    } else if (userType === 'advisor' || userType === 'company' || userType === 'partner') {
      retentionYears = 5;
      legalBasis = 'Art. 86+70 Ordynacja Podatkowa (5 lat — kontrahent B2B)';
    }

    const minRetentionUntil = new Date(now);
    minRetentionUntil.setFullYear(minRetentionUntil.getFullYear() + retentionYears);

    // Anonymize user document
    await userRef.update({
      display_name: ANON_DISPLAY_NAME,
      email: `deleted_${uid.slice(0, 8)}@anon.meteotrack.pl`,
      phone: FieldValue.delete(),
      phone_verified: false,
      photo_url: FieldValue.delete(),
      account_status: 'anonymized',
      anonymized_at: FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
      retention_policy: {
        user_type_at_deletion: userType,
        min_retention_until: minRetentionUntil,
        legal_basis: legalBasis,
        eligible_for_purge: false,
      },
    });

    // Delete Firebase Auth user
    try { await getAuth().deleteUser(uid); } catch { /* noop */ }

    // Delete WorkOS user
    try {
      const authProvider = new WorkOSAuthProvider(workosApiKey.value(), getAuth());
      const workosUserId = userData.workos_user_id ?? uid;
      await authProvider.deleteWorkOSUser(workosUserId as string);
    } catch { /* WorkOS user may not exist */ }

    await auditLog(db, staffUid, 'account_deleted', uid, request, {
      forced: true,
      user_type: userType,
      retention_years: retentionYears,
    });

    return { success: true, phase: 'anonymized' };
  },
);

// ---------------------------------------------------------------------------
// adminRevokeUserSessions — force logout a user
// ---------------------------------------------------------------------------

export const adminRevokeUserSessions = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const staffUid = requireStaffPermission(request, 'staff.users.manage');

    const { uid } = (request.data ?? {}) as { uid?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }

    const db = getFirestore();
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    try {
      await getAuth().revokeRefreshTokens(uid);
    } catch (err) {
      throw new HttpsError('internal', 'Failed to revoke sessions');
    }

    await auditLog(db, staffUid, 'sessions_revoked_by_admin', uid, request);

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// adminGetSyncDashboard — overview of WorkOS ↔ Firebase sync status
// ---------------------------------------------------------------------------

interface SyncDashboard {
  firebase_count: number;
  workos_count: number;
  synced: number;
  orphans: Array<{
    uid: string;
    type: string; // 'workos_orphan' | 'firebase_orphan' | 'mismatch'
    email: string;
    workos_user_id: string | null;
    mismatch_details: string[];
    last_checked_at: { seconds: number; nanoseconds: number } | null;
  }>;
  last_scan_at: { seconds: number; nanoseconds: number } | null;
}

export const adminGetSyncDashboard = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<SyncDashboard> => {
    requireStaffPermission(request, 'staff.sync.read');

    const db = getFirestore();

    // Get all sync status docs
    const syncSnapshot = await db.collection('user_sync_status').get();

    let synced = 0;
    const orphans: SyncDashboard['orphans'] = [];

    syncSnapshot.forEach((doc) => {
      const d = doc.data();
      if (d.sync_status === 'synced') {
        synced++;
      } else {
        orphans.push({
          uid: doc.id,
          type: d.sync_status ?? 'unknown',
          email: (d.email as string) ?? '',
          workos_user_id: (d.workos_user_id as string) ?? null,
          mismatch_details: (d.mismatch_details as string[]) ?? [],
          last_checked_at: toTimestamp(d.last_checked_at),
        });
      }
    });

    // Get last scan report
    const reportSnapshot = await db.collection('admin_reports')
      .where('type', '==', 'workos_sync_scan')
      .orderBy('created_at', 'desc')
      .limit(1)
      .get();

    const lastScan = reportSnapshot.empty ? null : toTimestamp(reportSnapshot.docs[0].data().created_at);

    return {
      firebase_count: synced + orphans.filter((o) => o.type === 'firebase_orphan' || o.type === 'mismatch').length,
      workos_count: synced + orphans.filter((o) => o.type === 'workos_orphan' || o.type === 'mismatch').length,
      synced,
      orphans,
      last_scan_at: lastScan,
    };
  },
);

// ---------------------------------------------------------------------------
// adminTriggerSyncScan — manually trigger WorkOS ↔ Firebase reconciliation
// ---------------------------------------------------------------------------

export const adminTriggerSyncScan = onCall(
  { region: 'europe-west1', timeoutSeconds: 300 },
  async (request: CallableRequest): Promise<{
    success: boolean;
    firebase_count: number;
    workos_count: number;
    synced: number;
    orphans_found: number;
  }> => {
    const staffUid = requireStaffPermission(request, 'staff.sync.execute');

    const db = getFirestore();
    const auth = getAuth();
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);

    // 0. Delete all existing user_sync_status docs (clean slate)
    const existingSyncDocs = await db.collection('user_sync_status').listDocuments();
    if (existingSyncDocs.length > 0) {
      const deleteChunks: typeof existingSyncDocs[] = [];
      for (let i = 0; i < existingSyncDocs.length; i += 400) {
        deleteChunks.push(existingSyncDocs.slice(i, i + 400));
      }
      for (const chunk of deleteChunks) {
        const delBatch = db.batch();
        for (const ref of chunk) delBatch.delete(ref);
        await delBatch.commit();
      }
    }

    // 1. Collect all WorkOS users
    const workosUsers = new Map<string, { id: string; email: string }>();
    let cursor: string | undefined;
    do {
      const page = await authProvider.listAllWorkOSUsers(100, cursor);
      for (const u of page.users) {
        workosUsers.set(u.id, { id: u.id, email: u.email });
      }
      cursor = page.nextCursor;
    } while (cursor);

    // 2. Collect all Firestore users
    const firestoreSnapshot = await db.collection('users')
      .where('account_status', 'in', ['active', 'suspended'])
      .get();

    const firestoreUsers = new Map<string, { uid: string; email: string; workos_user_id: string | null }>();
    firestoreSnapshot.forEach((doc) => {
      const d = doc.data();
      firestoreUsers.set(doc.id, {
        uid: doc.id,
        email: (d.email as string) ?? '',
        workos_user_id: (d.workos_user_id as string) ?? null,
      });
    });

    // 3. Build indices for matching
    // Primary: workos_user_id field → firestore uid
    const workosIdToUid = new Map<string, string>();
    // Secondary: email → first firestore uid (for fallback matching)
    const emailToUid = new Map<string, string>();
    for (const [uid, data] of firestoreUsers) {
      if (data.workos_user_id) {
        workosIdToUid.set(data.workos_user_id, uid);
      }
      if (data.email && !emailToUid.has(data.email.toLowerCase())) {
        emailToUid.set(data.email.toLowerCase(), uid);
      }
    }

    // 4. Reconcile
    let synced = 0;
    let orphansFound = 0;
    const now = FieldValue.serverTimestamp();
    const matchedFirestoreUids = new Set<string>();

    // Collect all sync docs to write
    const syncWrites: Array<{ docId: string; data: Record<string, unknown> }> = [];

    // Check WorkOS users against Firestore
    for (const [workosId, workosUser] of workosUsers) {
      // Match priority: (1) doc ID equals WorkOS ID, (2) workos_user_id field, (3) email
      let firestoreUid: string | undefined;

      // Priority 1: Firestore doc ID IS the WorkOS user ID
      if (firestoreUsers.has(workosId)) {
        firestoreUid = workosId;
      }
      // Priority 2: workos_user_id field on doc
      if (!firestoreUid) {
        firestoreUid = workosIdToUid.get(workosId);
      }
      // Priority 3: email fallback
      if (!firestoreUid) {
        firestoreUid = emailToUid.get(workosUser.email.toLowerCase());
      }

      if (firestoreUid) {
        matchedFirestoreUids.add(firestoreUid);
        const fsUser = firestoreUsers.get(firestoreUid)!;
        const mismatches: string[] = [];
        if (fsUser.email.toLowerCase() !== workosUser.email.toLowerCase()) {
          mismatches.push('email_differs');
        }

        if (mismatches.length > 0) {
          syncWrites.push({
            docId: firestoreUid,
            data: {
              workos_user_id: workosId,
              firebase_auth_exists: true,
              firestore_exists: true,
              workos_exists: true,
              sync_status: 'mismatch',
              mismatch_details: mismatches,
              email: fsUser.email,
              last_checked_at: now,
            },
          });
          orphansFound++;
        } else {
          syncWrites.push({
            docId: firestoreUid,
            data: {
              workos_user_id: workosId,
              firebase_auth_exists: true,
              firestore_exists: true,
              workos_exists: true,
              sync_status: 'synced',
              mismatch_details: [],
              email: fsUser.email,
              last_checked_at: now,
            },
          });
          synced++;
        }
      } else {
        // WorkOS orphan — exists in WorkOS but not in Firestore
        syncWrites.push({
          docId: `workos_${workosId}`,
          data: {
            workos_user_id: workosId,
            firebase_auth_exists: false,
            firestore_exists: false,
            workos_exists: true,
            sync_status: 'workos_orphan',
            mismatch_details: [],
            email: workosUser.email,
            last_checked_at: now,
          },
        });
        orphansFound++;
      }
    }

    // Check Firestore users not matched by any WorkOS user
    for (const [uid, fsUser] of firestoreUsers) {
      if (matchedFirestoreUids.has(uid)) continue;
      // This user has no matching WorkOS user — firebase orphan
      if (!workosUsers.has(uid)) {
        syncWrites.push({
          docId: uid,
          data: {
            workos_user_id: fsUser.workos_user_id ?? uid,
            firebase_auth_exists: true,
            firestore_exists: true,
            workos_exists: false,
            sync_status: 'firebase_orphan',
            mismatch_details: [],
            email: fsUser.email,
            last_checked_at: now,
          },
        });
        orphansFound++;
      }
    }

    // Write in batches of 400 (Firestore limit is 500)
    for (let i = 0; i < syncWrites.length; i += 400) {
      const chunk = syncWrites.slice(i, i + 400);
      const writeBatch = db.batch();
      for (const w of chunk) {
        writeBatch.set(db.collection('user_sync_status').doc(w.docId), w.data);
      }
      await writeBatch.commit();
    }

    // Save scan report
    await db.collection('admin_reports').add({
      type: 'workos_sync_scan',
      triggered_by: staffUid,
      firebase_count: firestoreUsers.size,
      workos_count: workosUsers.size,
      synced,
      orphans_found: orphansFound,
      created_at: FieldValue.serverTimestamp(),
    });

    await auditLog(db, staffUid, 'workos_sync_scan_triggered', staffUid, request, {
      firebase_count: firestoreUsers.size,
      workos_count: workosUsers.size,
      synced,
      orphans_found: orphansFound,
    });

    return {
      success: true,
      firebase_count: firestoreUsers.size,
      workos_count: workosUsers.size,
      synced,
      orphans_found: orphansFound,
    };
  },
);

// ---------------------------------------------------------------------------
// adminFixSyncOrphan — fix a single sync orphan
// ---------------------------------------------------------------------------

export const adminFixSyncOrphan = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean; action_taken: string }> => {
    const staffUid = requireStaffPermission(request, 'staff.sync.execute');

    const { sync_doc_id, action } = (request.data ?? {}) as {
      sync_doc_id?: string;
      action?: 'create_in_firebase' | 'create_in_workos' | 'delete_orphan';
    };

    if (!sync_doc_id || typeof sync_doc_id !== 'string') {
      throw new HttpsError('invalid-argument', 'sync_doc_id is required');
    }
    if (!action || !['create_in_firebase', 'create_in_workos', 'delete_orphan'].includes(action)) {
      throw new HttpsError('invalid-argument', 'action must be create_in_firebase, create_in_workos, or delete_orphan');
    }

    const db = getFirestore();
    const auth = getAuth();
    const syncRef = db.collection('user_sync_status').doc(sync_doc_id);
    const syncDoc = await syncRef.get();

    if (!syncDoc.exists) {
      throw new HttpsError('not-found', 'Sync status document not found');
    }

    const syncData = syncDoc.data()!;
    const syncStatus = syncData.sync_status as string;
    let actionTaken = '';

    if (action === 'delete_orphan') {
      // Delete the sync status doc and optionally clean up
      if (syncStatus === 'workos_orphan' && syncData.workos_user_id) {
        const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
        try {
          await authProvider.deleteWorkOSUser(syncData.workos_user_id as string);
        } catch { /* WorkOS user may already be gone */ }
      }
      await syncRef.delete();
      actionTaken = `Orphan ${sync_doc_id} deleted`;
    } else if (action === 'create_in_firebase') {
      if (syncStatus !== 'workos_orphan') {
        throw new HttpsError('failed-precondition', 'Can only create in Firebase for WorkOS orphans');
      }
      const email = syncData.email as string;
      if (!email) throw new HttpsError('failed-precondition', 'No email on orphan record');

      const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
      const firebaseUid = await authProvider.ensureFirebaseUserByEmail(email, syncData.workos_user_id as string);

      // Create Firestore user doc
      await db.collection('users').doc(firebaseUid).set({
        email,
        display_name: email.split('@')[0],
        user_type: 'farmer',
        account_status: 'active',
        verification_level: 'basic',
        auth_method: 'magic_link',
        workos_user_id: syncData.workos_user_id,
        created_at: FieldValue.serverTimestamp(),
        updated_at: FieldValue.serverTimestamp(),
      });

      // Update sync status
      await syncRef.delete();
      await db.collection('user_sync_status').doc(firebaseUid).set({
        workos_user_id: syncData.workos_user_id,
        firebase_auth_exists: true,
        firestore_exists: true,
        workos_exists: true,
        sync_status: 'synced',
        mismatch_details: [],
        email,
        last_checked_at: FieldValue.serverTimestamp(),
      });

      actionTaken = `Created Firebase user ${firebaseUid} for WorkOS orphan`;
    } else if (action === 'create_in_workos') {
      if (syncStatus !== 'firebase_orphan') {
        throw new HttpsError('failed-precondition', 'Can only create in WorkOS for Firebase orphans');
      }
      // For Firebase orphans, we just clear the stale workos_user_id
      const userRef = db.collection('users').doc(sync_doc_id);
      await userRef.update({
        workos_user_id: FieldValue.delete(),
        updated_at: FieldValue.serverTimestamp(),
      });
      await syncRef.update({
        sync_status: 'synced',
        workos_exists: false,
        workos_user_id: null,
        mismatch_details: [],
        last_checked_at: FieldValue.serverTimestamp(),
      });
      actionTaken = `Cleared stale WorkOS reference for Firebase user ${sync_doc_id}`;
    }

    await auditLog(db, staffUid, 'sync_orphan_fixed', sync_doc_id, request, {
      action,
      action_taken: actionTaken,
    });

    return { success: true, action_taken: actionTaken };
  },
);

// ---------------------------------------------------------------------------
// adminGetRetentionDashboard — overview of data retention status
// ---------------------------------------------------------------------------

interface RetentionAccount {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  account_status: string;
  deletion_requested_at: { seconds: number; nanoseconds: number } | null;
  anonymized_at: { seconds: number; nanoseconds: number } | null;
  retention_policy: {
    user_type_at_deletion: string;
    min_retention_until: { seconds: number; nanoseconds: number };
    legal_basis: string;
    eligible_for_purge: boolean;
  } | null;
}

interface RetentionDashboard {
  pending_deletion: RetentionAccount[];
  anonymized: RetentionAccount[];
  eligible_for_purge: number;
  last_scan_at: { seconds: number; nanoseconds: number } | null;
}

export const adminGetRetentionDashboard = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<RetentionDashboard> => {
    requireStaffPermission(request, 'staff.retention.read');

    const db = getFirestore();

    // Fetch pending_deletion and anonymized users in parallel
    const [pendingSnap, anonymizedSnap, reportSnap] = await Promise.all([
      db.collection('users').where('account_status', '==', 'pending_deletion').get(),
      db.collection('users').where('account_status', '==', 'anonymized').get(),
      db.collection('admin_reports')
        .where('type', '==', 'retention_scan')
        .orderBy('created_at', 'desc')
        .limit(1)
        .get(),
    ]);

    const mapAccount = (doc: FirebaseFirestore.QueryDocumentSnapshot): RetentionAccount => {
      const d = doc.data();
      const rp = d.retention_policy;
      return {
        uid: doc.id,
        display_name: d.display_name ?? '',
        email: d.email ?? '',
        user_type: d.user_type ?? 'farmer',
        account_status: d.account_status ?? '',
        deletion_requested_at: toTimestamp(d.deletion_requested_at),
        anonymized_at: toTimestamp(d.anonymized_at),
        retention_policy: rp
          ? {
              user_type_at_deletion: (rp.user_type_at_deletion as string) ?? '',
              min_retention_until: toTimestamp(rp.min_retention_until) ?? { seconds: 0, nanoseconds: 0 },
              legal_basis: (rp.legal_basis as string) ?? '',
              eligible_for_purge: (rp.eligible_for_purge as boolean) ?? false,
            }
          : null,
      };
    };

    const pendingDeletion = pendingSnap.docs.map(mapAccount);
    const anonymized = anonymizedSnap.docs.map(mapAccount);

    const eligibleForPurge = anonymized.filter((a) =>
      a.retention_policy?.eligible_for_purge === true,
    ).length;

    const lastScan = reportSnap.empty ? null : toTimestamp(reportSnap.docs[0].data().created_at);

    return {
      pending_deletion: pendingDeletion,
      anonymized,
      eligible_for_purge: eligibleForPurge,
      last_scan_at: lastScan,
    };
  },
);

// ---------------------------------------------------------------------------
// adminBulkPurge — purge multiple accounts that are eligible
// ---------------------------------------------------------------------------

export const adminBulkPurge = onCall(
  { region: 'europe-west1', timeoutSeconds: 300 },
  async (request: CallableRequest): Promise<{ success: boolean; purged: number; skipped: number; errors: string[] }> => {
    const staffUid = requireStaffPermission(request, 'staff.retention.purge');

    const { uids } = (request.data ?? {}) as { uids?: string[] };
    if (!uids || !Array.isArray(uids) || uids.length === 0) {
      throw new HttpsError('invalid-argument', 'uids array is required');
    }
    if (uids.length > 50) {
      throw new HttpsError('invalid-argument', 'Maximum 50 accounts per batch');
    }

    const db = getFirestore();
    let purged = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const uid of uids) {
      try {
        const userRef = db.collection('users').doc(uid);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
          errors.push(`${uid}: nie znaleziono`);
          skipped++;
          continue;
        }

        const userData = userDoc.data()!;
        if (userData.account_status !== 'anonymized') {
          errors.push(`${uid}: status ${userData.account_status} (wymagany: anonymized)`);
          skipped++;
          continue;
        }

        // Check retention period
        const retentionPolicy = userData.retention_policy;
        if (retentionPolicy?.min_retention_until) {
          const minRetentionDate = retentionPolicy.min_retention_until.toDate
            ? retentionPolicy.min_retention_until.toDate()
            : new Date(retentionPolicy.min_retention_until.seconds * 1000);

          if (minRetentionDate > new Date()) {
            errors.push(`${uid}: retencja do ${minRetentionDate.toLocaleDateString('pl-PL')}`);
            skipped++;
            continue;
          }
        }

        // Delete WorkOS user if still exists
        try {
          const authProvider = new WorkOSAuthProvider(workosApiKey.value(), getAuth());
          const workosUserId = userData.workos_user_id ?? uid;
          await authProvider.deleteWorkOSUser(workosUserId as string);
        } catch { /* WorkOS user may already be gone */ }

        // Delete Firebase Auth if still exists
        try { await getAuth().deleteUser(uid); } catch { /* noop */ }

        // Purge: delete user doc and member entries
        const batch = db.batch();
        const memberships = (userData.farm_memberships ?? []) as Array<Record<string, unknown>>;
        for (const m of memberships) {
          const accountId = (m.account_id as string) ?? uid;
          const farmId = m.farm_id as string;
          if (!farmId) continue;
          const memberRef = db.collection('accounts').doc(accountId)
            .collection('farms').doc(farmId)
            .collection('members').doc(uid);
          batch.delete(memberRef);
        }
        batch.delete(userRef);

        // Also clean up sync status
        const syncRef = db.collection('user_sync_status').doc(uid);
        batch.delete(syncRef);

        await batch.commit();
        purged++;
      } catch (err: unknown) {
        errors.push(`${uid}: ${err instanceof Error ? err.message : 'nieznany blad'}`);
        skipped++;
      }
    }

    await auditLog(db, staffUid, 'bulk_purge_executed', staffUid, request, {
      total: uids.length,
      purged,
      skipped,
      errors,
    });

    return { success: true, purged, skipped, errors };
  },
);

// ---------------------------------------------------------------------------
// adminPurgeUser — instant single-user purge (hard delete from all systems)
// Bypasses retention — intended for test accounts and admin override.
// ---------------------------------------------------------------------------

export const adminPurgeUser = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const staffUid = requireStaffPermission(request, 'staff.retention.purge');

    const { uid } = (request.data ?? {}) as { uid?: string };
    if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'uid is required');
    }
    if (uid === staffUid) {
      throw new HttpsError('failed-precondition', 'Cannot purge your own account');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data()!;
    const email = (userData.email as string) ?? '';
    const userType = (userData.user_type as string) ?? '';

    // Delete from WorkOS
    try {
      const authProvider = new WorkOSAuthProvider(workosApiKey.value(), getAuth());
      const workosUserId = (userData.workos_user_id as string) ?? uid;
      await authProvider.deleteWorkOSUser(workosUserId);
    } catch { /* WorkOS user may not exist */ }

    // Delete from Firebase Auth
    try { await getAuth().deleteUser(uid); } catch { /* noop */ }

    // Delete Firestore documents
    const batch = db.batch();
    const memberships = (userData.farm_memberships ?? []) as Array<Record<string, unknown>>;
    for (const m of memberships) {
      const accountId = (m.account_id as string) ?? uid;
      const farmId = m.farm_id as string;
      if (!farmId) continue;
      batch.delete(
        db.collection('accounts').doc(accountId)
          .collection('farms').doc(farmId)
          .collection('members').doc(uid),
      );
    }
    batch.delete(userRef);
    batch.delete(db.collection('user_sync_status').doc(uid));
    await batch.commit();

    await auditLog(db, staffUid, 'account_purged', uid, request, {
      email,
      user_type: userType,
      bypassed_retention: true,
    });

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// adminGetAuditLogs — query audit logs with filters
// ---------------------------------------------------------------------------

interface AuditLogEntry {
  id: string;
  uid: string;
  event_type: string;
  target_uid: string;
  ip_address: string;
  user_agent: string;
  metadata: Record<string, unknown> | null;
  created_at: { seconds: number; nanoseconds: number } | null;
}

export const adminGetAuditLogs = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest): Promise<{
    logs: AuditLogEntry[];
    next_cursor: string | null;
  }> => {
    requireStaffPermission(request, 'staff.audit.read');

    const {
      event_type,
      target_uid,
      staff_uid,
      date_from,
      date_to,
      limit = 50,
      cursor,
    } = (request.data ?? {}) as {
      event_type?: string;
      target_uid?: string;
      staff_uid?: string;
      date_from?: string;
      date_to?: string;
      limit?: number;
      cursor?: string;
    };

    const db = getFirestore();
    const clampedLimit = Math.min(Math.max(limit, 1), 100);

    let query = db.collection('audit_logs').orderBy('created_at', 'desc');

    if (event_type) {
      query = query.where('event_type', '==', event_type);
    }
    if (target_uid) {
      query = query.where('target_uid', '==', target_uid);
    }
    if (staff_uid) {
      query = query.where('uid', '==', staff_uid);
    }
    if (date_from) {
      query = query.where('created_at', '>=', new Date(date_from));
    }
    if (date_to) {
      query = query.where('created_at', '<=', new Date(date_to));
    }

    if (cursor) {
      const cursorDoc = await db.collection('audit_logs').doc(cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    const snapshot = await query.limit(clampedLimit + 1).get();
    let docs = snapshot.docs;
    let nextCursor: string | null = null;

    if (docs.length > clampedLimit) {
      nextCursor = docs[clampedLimit - 1].id;
      docs = docs.slice(0, clampedLimit);
    }

    const logs: AuditLogEntry[] = docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        uid: (d.uid as string) ?? '',
        event_type: (d.event_type as string) ?? '',
        target_uid: (d.target_uid as string) ?? '',
        ip_address: (d.ip_address as string) ?? '',
        user_agent: (d.user_agent as string) ?? '',
        metadata: (d.metadata as Record<string, unknown>) ?? null,
        created_at: toTimestamp(d.created_at),
      };
    });

    return { logs, next_cursor: nextCursor };
  },
);

// ---------------------------------------------------------------------------
// adminTriggerRetentionScan — manual retention eligibility scan
// ---------------------------------------------------------------------------

export const adminTriggerRetentionScan = onCall(
  { region: 'europe-west1', timeoutSeconds: 120 },
  async (request: CallableRequest): Promise<{
    success: boolean;
    scanned: number;
    newly_eligible: number;
  }> => {
    const staffUid = requireStaffPermission(request, 'staff.retention.read');

    const db = getFirestore();

    // Fetch all anonymized accounts
    const snapshot = await db.collection('users')
      .where('account_status', '==', 'anonymized')
      .get();

    const now = new Date();
    let scanned = 0;
    let newlyEligible = 0;

    for (const doc of snapshot.docs) {
      scanned++;
      const data = doc.data();
      const rp = data.retention_policy;
      if (!rp) continue;
      if (rp.eligible_for_purge === true) continue; // already marked

      const minRetention = rp.min_retention_until;
      if (!minRetention) continue;

      const minDate = typeof (minRetention as { toDate?: unknown }).toDate === 'function'
        ? (minRetention as { toDate: () => Date }).toDate()
        : new Date(((minRetention as { _seconds?: number; seconds?: number })._seconds ?? (minRetention as { seconds?: number }).seconds ?? 0) * 1000);

      if (minDate <= now) {
        await doc.ref.update({ 'retention_policy.eligible_for_purge': true });
        newlyEligible++;
      }
    }

    // Save scan report
    await db.collection('admin_reports').add({
      type: 'retention_scan',
      triggered_by: staffUid,
      scanned,
      newly_eligible: newlyEligible,
      created_at: FieldValue.serverTimestamp(),
    });

    await auditLog(db, staffUid, 'retention_scan_triggered', staffUid, request, {
      scanned,
      newly_eligible: newlyEligible,
    });

    return { success: true, scanned, newly_eligible: newlyEligible };
  },
);
