import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { FieldValue } from 'firebase-admin/firestore';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims } from '@meteotrack/shared';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';

const workosApiKey = defineString('WORKOS_API_KEY');

const REGION = 'europe-west1';
const ANON_DISPLAY_NAME = 'Usunięty użytkownik';
const ANON_EMAIL = 'deleted@anon.meteotrack.pl';

function requireAuth(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  return request.auth.uid;
}

function requireStaff(request: CallableRequest, permission: StaffPermission): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const claims = extractClaims(request.auth);
  const result = checkStaffPermission(claims, permission);
  if (!result.ok) throw new HttpsError('permission-denied', result.reason);
  return request.auth.uid;
}

// ---------------------------------------------------------------------------
// 1. requestAccountDeletion — Phase 1: Deactivation
//    Who: account owner OR staff (staff.users.manage)
// ---------------------------------------------------------------------------

export const requestAccountDeletion = onCall(
  { region: REGION },
  async (request: CallableRequest) => {
    const callerUid = requireAuth(request);
    const data = request.data as { target_uid?: string };

    // Determine target: self or staff-targeted
    let targetUid = callerUid;
    if (data.target_uid && data.target_uid !== callerUid) {
      requireStaff(request, 'staff.users.manage');
      targetUid = data.target_uid;
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(targetUid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const currentStatus = userDoc.data()?.account_status;
    if (currentStatus === 'pending_deletion') {
      throw new HttpsError('failed-precondition', 'Account is already pending deletion');
    }
    if (currentStatus === 'anonymized' || currentStatus === 'deleted') {
      throw new HttpsError('failed-precondition', 'Account is already deleted or anonymized');
    }

    await userRef.update({
      account_status: 'pending_deletion',
      deletion_requested_at: FieldValue.serverTimestamp(),
      deletion_requested_by: callerUid,
      updated_at: FieldValue.serverTimestamp(),
    });

    // Disable Firebase Auth account (blocks login)
    try {
      await getAuth().updateUser(targetUid, { disabled: true });
    } catch { /* user may not exist in Firebase Auth (dev mode) */ }

    return { success: true, phase: 'pending_deletion' };
  },
);

// ---------------------------------------------------------------------------
// 2. cancelAccountDeletion — Revert Phase 1
//    Who: account owner OR staff (staff.users.manage)
// ---------------------------------------------------------------------------

export const cancelAccountDeletion = onCall(
  { region: REGION },
  async (request: CallableRequest) => {
    const callerUid = requireAuth(request);
    const data = request.data as { target_uid?: string };

    let targetUid = callerUid;
    if (data.target_uid && data.target_uid !== callerUid) {
      requireStaff(request, 'staff.users.manage');
      targetUid = data.target_uid;
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(targetUid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    if (userDoc.data()?.account_status !== 'pending_deletion') {
      throw new HttpsError('failed-precondition', 'Account is not pending deletion');
    }

    await userRef.update({
      account_status: 'active',
      deletion_requested_at: FieldValue.delete(),
      deletion_requested_by: FieldValue.delete(),
      updated_at: FieldValue.serverTimestamp(),
    });

    // Re-enable Firebase Auth account
    try {
      await getAuth().updateUser(targetUid, { disabled: false });
    } catch { /* noop */ }

    return { success: true, phase: 'active' };
  },
);

// ---------------------------------------------------------------------------
// 3. executeAccountAnonymization — Phase 2: Hard delete personal data
//    Who: account owner (self) OR staff (staff.users.manage)
//    Precondition: account_status == 'pending_deletion'
// ---------------------------------------------------------------------------

export const executeAccountAnonymization = onCall(
  { region: REGION },
  async (request: CallableRequest) => {
    const callerUid = requireAuth(request);
    const data = request.data as { target_uid?: string };

    let targetUid = callerUid;
    if (data.target_uid && data.target_uid !== callerUid) {
      requireStaff(request, 'staff.users.manage');
      targetUid = data.target_uid;
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(targetUid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const userData = userDoc.data()!;
    if (userData.account_status !== 'pending_deletion') {
      throw new HttpsError(
        'failed-precondition',
        'Account must be in pending_deletion state before anonymization',
      );
    }

    // Determine retention policy
    const userType = (userData.user_type as string) ?? 'farmer';
    const now = new Date();
    let retentionYears = 6;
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

    const batch = db.batch();

    // 1. Anonymize user profile — wipe all personal data
    batch.update(userRef, {
      display_name: ANON_DISPLAY_NAME,
      email: `deleted_${targetUid.slice(0, 8)}@anon.meteotrack.pl`,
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
      // Keep: uid, user_type, farm_memberships (for record linkage), created_at
      // Keep: deletion_requested_at, deletion_requested_by (audit trail)
    });

    // 2. Anonymize denormalized member entries across all accounts/farms
    const memberships = (userData.farm_memberships ?? []) as Array<Record<string, unknown>>;
    for (const m of memberships) {
      const accountId = (m.account_id as string) ?? targetUid;
      const farmId = m.farm_id as string;
      if (!farmId) continue;

      const memberRef = db
        .collection('accounts')
        .doc(accountId)
        .collection('farms')
        .doc(farmId)
        .collection('members')
        .doc(targetUid);

      const memberDoc = await memberRef.get();
      if (memberDoc.exists) {
        batch.update(memberRef, {
          display_name: ANON_DISPLAY_NAME,
          email: ANON_EMAIL,
        });
      }
    }

    // 3. Anonymize invitations sent by this user
    for (const m of memberships) {
      const accountId = (m.account_id as string) ?? targetUid;
      const farmId = m.farm_id as string;
      if (!farmId) continue;

      const invSnap = await db
        .collection('accounts')
        .doc(accountId)
        .collection('farms')
        .doc(farmId)
        .collection('invitations')
        .where('invited_by', '==', targetUid)
        .get();

      for (const inv of invSnap.docs) {
        batch.update(inv.ref, { invited_by_name: ANON_DISPLAY_NAME });
      }
    }

    await batch.commit();

    // 4. Delete Firebase Auth user (permanent)
    try {
      await getAuth().deleteUser(targetUid);
    } catch { /* may already be deleted or not exist */ }

    // 5. Delete WorkOS user if workos_user_id is present
    const workosUserId = userData.workos_user_id as string | undefined;
    if (workosUserId) {
      try {
        const authProvider = new WorkOSAuthProvider(workosApiKey.value(), getAuth());
        await authProvider.deleteWorkOSUser(workosUserId);
      } catch { /* WorkOS user may already be gone */ }
    }

    // 6. Clean up sync status
    try {
      await db.collection('user_sync_status').doc(targetUid).delete();
    } catch { /* noop */ }

    return { success: true, phase: 'anonymized' };
  },
);

// ---------------------------------------------------------------------------
// 4. purgeAnonymizedAccount — Phase 3: Full data cleanup
//    Who: staff only (admin.full_access)
//    Precondition: account_status == 'anonymized'
//    Use after legal retention period (3+ years)
// ---------------------------------------------------------------------------

export const purgeAnonymizedAccount = onCall(
  { region: REGION },
  async (request: CallableRequest) => {
    requireStaff(request, 'admin.full_access');
    const data = request.data as { target_uid: string };

    if (!data.target_uid) {
      throw new HttpsError('invalid-argument', 'target_uid is required');
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(data.target_uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) throw new HttpsError('not-found', 'User not found');

    const userData = userDoc.data()!;
    if (userData.account_status !== 'anonymized') {
      throw new HttpsError(
        'failed-precondition',
        'Account must be anonymized before purge',
      );
    }

    // Check retention period
    const retentionPolicy = userData.retention_policy;
    if (retentionPolicy?.min_retention_until) {
      const minRetentionDate = retentionPolicy.min_retention_until.toDate
        ? retentionPolicy.min_retention_until.toDate()
        : new Date(retentionPolicy.min_retention_until.seconds * 1000);

      if (minRetentionDate > new Date()) {
        const formattedDate = minRetentionDate.toLocaleDateString('pl-PL');
        throw new HttpsError(
          'failed-precondition',
          `Retencja danych nie minela. Mozna usunac po: ${formattedDate}. Podstawa: ${retentionPolicy.legal_basis}`,
        );
      }
    }

    const batch = db.batch();

    // Remove all member entries from farms
    const memberships = (userData.farm_memberships ?? []) as Array<Record<string, unknown>>;
    for (const m of memberships) {
      const accountId = (m.account_id as string) ?? data.target_uid;
      const farmId = m.farm_id as string;
      if (!farmId) continue;

      const memberRef = db
        .collection('accounts')
        .doc(accountId)
        .collection('farms')
        .doc(farmId)
        .collection('members')
        .doc(data.target_uid);

      batch.delete(memberRef);
    }

    // Delete the user document itself
    batch.delete(userRef);

    await batch.commit();

    return { success: true, phase: 'purged' };
  },
);
