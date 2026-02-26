import { HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { WorkOS } from '@workos-inc/node';
import { createFunction, requireAuth, resolveAccountId, getDb } from './helpers';
import type { FarmRole } from '@meteotrack/shared';

const workosApiKey = defineString('WORKOS_API_KEY');

let _workos: WorkOS | null = null;
function getWorkOS(): WorkOS {
  if (!_workos) {
    _workos = new WorkOS(workosApiKey.value());
  }
  return _workos;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FarmMemberDto {
  uid: string;
  display_name: string;
  email: string;
  role: FarmRole;
  joined_at: { seconds: number; nanoseconds: number };
}

interface FarmInvitationDto {
  id: string;
  email: string;
  role: FarmRole;
  status: 'pending' | 'accepted' | 'cancelled';
  invited_by: string;
  invited_by_name: string;
  created_at: { seconds: number; nanoseconds: number };
  expires_at: { seconds: number; nanoseconds: number };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

// ---------------------------------------------------------------------------
// 1. listFarmMembers — farm.member.read
// ---------------------------------------------------------------------------

export const listFarmMembers = createFunction(async (request: CallableRequest) => {
  requireAuth(request);
  const accountId = resolveAccountId(request);
  const data = request.data as { farm_id: string };

  if (!data.farm_id) {
    throw new HttpsError('invalid-argument', 'farm_id is required');
  }

  const db = getDb();
  const farmRef = db.collection('accounts').doc(accountId).collection('farms').doc(data.farm_id);

  // Fetch members sub-collection
  let membersSnap = await farmRef.collection('members').get();

  // Lazy-populate: if members sub-collection is empty, seed the account owner
  if (membersSnap.empty) {
    try {
      // accountId = Firebase Auth UID of the account owner
      const ownerRecord = await getAuth().getUser(accountId);
      await farmRef.collection('members').doc(accountId).set({
        uid: accountId,
        display_name: ownerRecord.displayName ?? ownerRecord.email ?? 'Właściciel',
        email: ownerRecord.email ?? '',
        role: 'owner',
        joined_at: FieldValue.serverTimestamp(),
      });
    } catch {
      // Fallback: seed the caller as owner
      await farmRef.collection('members').doc(request.auth!.uid).set({
        uid: request.auth!.uid,
        display_name: request.auth?.token?.name ?? request.auth?.token?.email ?? 'Właściciel',
        email: request.auth?.token?.email ?? '',
        role: 'owner',
        joined_at: FieldValue.serverTimestamp(),
      });
    }
    membersSnap = await farmRef.collection('members').get();
  }

  const members: FarmMemberDto[] = membersSnap.docs.map((doc) => {
    const d = doc.data();
    return {
      uid: d.uid ?? doc.id,
      display_name: d.display_name ?? '',
      email: d.email ?? '',
      role: d.role as FarmRole,
      joined_at: d.joined_at ?? { seconds: 0, nanoseconds: 0 },
    };
  });

  // Fetch pending invitations (single-field filter avoids composite index)
  const invSnap = await farmRef
    .collection('invitations')
    .where('status', '==', 'pending')
    .get();

  const now = Math.floor(Date.now() / 1000);
  const invitations: FarmInvitationDto[] = [];

  for (const doc of invSnap.docs) {
    const d = doc.data();
    const expiresAt = d.expires_at?.seconds ?? 0;

    // Auto-expire
    if (expiresAt > 0 && expiresAt < now) {
      await doc.ref.update({ status: 'expired' });
      continue;
    }

    invitations.push({
      id: doc.id,
      email: d.email ?? '',
      role: d.role as FarmRole,
      status: d.status,
      invited_by: d.invited_by ?? '',
      invited_by_name: d.invited_by_name ?? '',
      created_at: d.created_at ?? { seconds: 0, nanoseconds: 0 },
      expires_at: d.expires_at ?? { seconds: 0, nanoseconds: 0 },
    });
  }

  return { members, invitations };
});

// ---------------------------------------------------------------------------
// 2. inviteFarmMember — farm.member.invite
// ---------------------------------------------------------------------------

export const inviteFarmMember = createFunction(async (request: CallableRequest) => {
  const uid = requireAuth(request);
  const accountId = resolveAccountId(request);
  const data = request.data as { farm_id: string; email: string; role: string };

  if (!data.farm_id || !data.email || !data.role) {
    throw new HttpsError('invalid-argument', 'farm_id, email, and role are required');
  }

  const email = data.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new HttpsError('invalid-argument', 'Invalid email format');
  }

  const role = data.role as FarmRole;
  if (!['manager', 'worker', 'viewer'].includes(role)) {
    throw new HttpsError('invalid-argument', 'Role must be manager, worker, or viewer');
  }

  const db = getDb();
  const farmRef = db.collection('accounts').doc(accountId).collection('farms').doc(data.farm_id);

  // Check farm exists
  const farmDoc = await farmRef.get();
  if (!farmDoc.exists) {
    throw new HttpsError('not-found', 'Farm not found');
  }
  const farmName = farmDoc.data()?.name ?? '';

  // Check not self-invite
  const inviterDoc = await db.collection('users').doc(uid).get();
  const inviterEmail = inviterDoc.data()?.email?.toLowerCase();
  if (inviterEmail === email) {
    throw new HttpsError('invalid-argument', 'Cannot invite yourself');
  }

  // Check no existing membership for this email across ALL farms in the account
  const allFarmsSnap = await db.collection('accounts').doc(accountId).collection('farms').get();
  for (const farm of allFarmsSnap.docs) {
    const membersSnap = await farm.ref.collection('members').get();
    for (const m of membersSnap.docs) {
      if (m.data().email?.toLowerCase() === email) {
        throw new HttpsError(
          'already-exists',
          'Ten adres email jest już przypisany do członka tego konta',
        );
      }
    }
    // Check pending invitations across all farms in the account
    const invSnap = await farm.ref
      .collection('invitations')
      .where('email', '==', email)
      .where('status', '==', 'pending')
      .get();
    if (!invSnap.empty) {
      throw new HttpsError(
        'already-exists',
        'Zaproszenie dla tego adresu email już oczekuje na tym koncie',
      );
    }
  }

  const now = FieldValue.serverTimestamp();
  const expiresAtSeconds = Math.floor(Date.now() / 1000) + SEVEN_DAYS_SECONDS;
  const inviterName = inviterDoc.data()?.display_name ?? 'Użytkownik';

  const invRef = await farmRef.collection('invitations').add({
    email,
    role,
    status: 'pending',
    invited_by: uid,
    invited_by_name: inviterName,
    farm_name: farmName,
    created_at: now,
    expires_at: { seconds: expiresAtSeconds, nanoseconds: 0 },
  });

  // Send invitation email via WorkOS
  try {
    const workos = getWorkOS();
    const workosInv = await workos.userManagement.sendInvitation({
      email,
      expiresInDays: 7,
    });
    // Store WorkOS invitation ID for later revocation
    await invRef.update({ workos_invitation_id: workosInv.id });
  } catch (err) {
    // Log but don't fail — the Firestore invitation is already created
    console.error('WorkOS sendInvitation failed:', err);
  }

  return { invitation_id: invRef.id };
});

// ---------------------------------------------------------------------------
// 3. removeFarmMember — farm.member.remove
// ---------------------------------------------------------------------------

export const removeFarmMember = createFunction(async (request: CallableRequest) => {
  const uid = requireAuth(request);
  const accountId = resolveAccountId(request);
  const data = request.data as { farm_id: string; user_id: string };

  if (!data.farm_id || !data.user_id) {
    throw new HttpsError('invalid-argument', 'farm_id and user_id are required');
  }

  if (data.user_id === uid) {
    throw new HttpsError('invalid-argument', 'Cannot remove yourself');
  }

  const db = getDb();
  const farmRef = db.collection('accounts').doc(accountId).collection('farms').doc(data.farm_id);

  // Check target member exists and is not owner
  const memberDoc = await farmRef.collection('members').doc(data.user_id).get();
  if (!memberDoc.exists) {
    throw new HttpsError('not-found', 'Member not found');
  }

  if (memberDoc.data()?.role === 'owner') {
    throw new HttpsError('permission-denied', 'Cannot remove the farm owner');
  }

  const batch = db.batch();

  // Remove from denormalized members sub-collection
  batch.delete(farmRef.collection('members').doc(data.user_id));

  // Remove from user's farm_memberships array
  const userRef = db.collection('users').doc(data.user_id);
  const userDoc = await userRef.get();
  if (userDoc.exists) {
    const memberships = (userDoc.data()?.farm_memberships ?? []) as Array<Record<string, unknown>>;
    const updated = memberships.filter((m) => m.farm_id !== data.farm_id);
    batch.update(userRef, { farm_memberships: updated });
  }

  await batch.commit();

  // Clean up team_accounts custom claim if no more memberships on this account
  const accountIdStr = accountId as string;
  try {
    const remainingOnAccount = ((userDoc.data()?.farm_memberships ?? []) as Array<Record<string, unknown>>)
      .filter((m) => m.farm_id !== data.farm_id && m.account_id === accountIdStr);
    if (remainingOnAccount.length === 0) {
      const authAdmin = getAuth();
      const claims = (await authAdmin.getUser(data.user_id)).customClaims ?? {};
      const teamAccounts: string[] = (claims.team_accounts ?? []).filter((a: string) => a !== accountIdStr);
      await authAdmin.setCustomUserClaims(data.user_id, { ...claims, team_accounts: teamAccounts });
    }
  } catch { /* non-critical — claim cleanup */ }

  return { success: true };
});

// ---------------------------------------------------------------------------
// 4. changeFarmMemberRole — farm.member.change_role
// ---------------------------------------------------------------------------

export const changeFarmMemberRole = createFunction(async (request: CallableRequest) => {
  const uid = requireAuth(request);
  const accountId = resolveAccountId(request);
  const data = request.data as { farm_id: string; user_id: string; new_role: string };

  if (!data.farm_id || !data.user_id || !data.new_role) {
    throw new HttpsError('invalid-argument', 'farm_id, user_id, and new_role are required');
  }

  const newRole = data.new_role as FarmRole;
  if (!['manager', 'worker', 'viewer'].includes(newRole)) {
    throw new HttpsError('invalid-argument', 'new_role must be manager, worker, or viewer');
  }

  if (data.user_id === uid) {
    throw new HttpsError('invalid-argument', 'Cannot change your own role');
  }

  const db = getDb();
  const farmRef = db.collection('accounts').doc(accountId).collection('farms').doc(data.farm_id);

  // Check target member
  const memberDoc = await farmRef.collection('members').doc(data.user_id).get();
  if (!memberDoc.exists) {
    throw new HttpsError('not-found', 'Member not found');
  }

  if (memberDoc.data()?.role === 'owner') {
    throw new HttpsError('permission-denied', 'Cannot change the owner\'s role');
  }

  const batch = db.batch();

  // Update denormalized member
  batch.update(farmRef.collection('members').doc(data.user_id), { role: newRole });

  // Update user's farm_memberships array
  const userRef = db.collection('users').doc(data.user_id);
  const userDoc = await userRef.get();
  if (userDoc.exists) {
    const memberships = (userDoc.data()?.farm_memberships ?? []) as Array<Record<string, unknown>>;
    const updated = memberships.map((m) =>
      m.farm_id === data.farm_id ? { ...m, role: newRole } : m,
    );
    batch.update(userRef, { farm_memberships: updated });
  }

  await batch.commit();

  return { success: true };
});

// ---------------------------------------------------------------------------
// 5. cancelFarmInvitation — farm.member.invite
// ---------------------------------------------------------------------------

export const cancelFarmInvitation = createFunction(async (request: CallableRequest) => {
  requireAuth(request);
  const accountId = resolveAccountId(request);
  const data = request.data as { farm_id: string; invitation_id: string };

  if (!data.farm_id || !data.invitation_id) {
    throw new HttpsError('invalid-argument', 'farm_id and invitation_id are required');
  }

  const db = getDb();
  const invRef = db
    .collection('accounts')
    .doc(accountId)
    .collection('farms')
    .doc(data.farm_id)
    .collection('invitations')
    .doc(data.invitation_id);

  const invDoc = await invRef.get();
  if (!invDoc.exists) {
    throw new HttpsError('not-found', 'Invitation not found');
  }

  if (invDoc.data()?.status !== 'pending') {
    throw new HttpsError('failed-precondition', 'Invitation is no longer pending');
  }

  // Revoke WorkOS invitation if one was sent
  const workosInvitationId = invDoc.data()?.workos_invitation_id;
  if (workosInvitationId) {
    try {
      const workos = getWorkOS();
      await workos.userManagement.revokeInvitation(workosInvitationId);
    } catch (err) {
      console.error('WorkOS revokeInvitation failed:', err);
    }
  }

  await invRef.update({
    status: 'cancelled',
    cancelled_at: FieldValue.serverTimestamp(),
  });

  return { success: true };
});

// ---------------------------------------------------------------------------
// 6. acceptFarmInvitation — accept a pending invitation
// ---------------------------------------------------------------------------

export const acceptFarmInvitation = createFunction(async (request: CallableRequest) => {
  const uid = requireAuth(request);
  const data = request.data as { farm_id: string; invitation_id: string; account_id: string };

  if (!data.farm_id || !data.invitation_id || !data.account_id) {
    throw new HttpsError('invalid-argument', 'farm_id, invitation_id, and account_id are required');
  }

  const db = getDb();
  const farmRef = db
    .collection('accounts')
    .doc(data.account_id)
    .collection('farms')
    .doc(data.farm_id);

  // Check farm exists
  const farmDoc = await farmRef.get();
  if (!farmDoc.exists) {
    throw new HttpsError('not-found', 'Farm not found');
  }

  const invRef = farmRef.collection('invitations').doc(data.invitation_id);
  const invDoc = await invRef.get();
  if (!invDoc.exists) {
    throw new HttpsError('not-found', 'Invitation not found');
  }

  const invData = invDoc.data()!;
  if (invData.status !== 'pending') {
    throw new HttpsError('failed-precondition', 'Invitation is no longer pending');
  }

  // Check expiration
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = invData.expires_at?.seconds ?? 0;
  if (expiresAt > 0 && expiresAt < now) {
    await invRef.update({ status: 'expired' });
    throw new HttpsError('failed-precondition', 'Invitation has expired');
  }

  // Verify caller's email matches the invitation email
  const callerEmail = request.auth?.token?.email?.toLowerCase();
  if (!callerEmail || callerEmail !== invData.email?.toLowerCase()) {
    throw new HttpsError('permission-denied', 'This invitation is not for your email address');
  }

  // Check email/phone uniqueness across ALL farms in this account
  const allFarmsSnap = await db
    .collection('accounts')
    .doc(data.account_id)
    .collection('farms')
    .get();
  for (const farm of allFarmsSnap.docs) {
    const membersSnap = await farm.ref.collection('members').get();
    for (const m of membersSnap.docs) {
      if (m.data().email?.toLowerCase() === callerEmail && m.id !== uid) {
        throw new HttpsError(
          'already-exists',
          'Jesteś już członkiem tego konta (inny profil z tym samym emailem)',
        );
      }
    }
  }

  const farmName = farmDoc.data()?.name ?? '';
  const displayName = request.auth?.token?.name ?? request.auth?.token?.email ?? 'Użytkownik';

  const batch = db.batch();

  // Add to members sub-collection
  batch.set(farmRef.collection('members').doc(uid), {
    uid,
    display_name: displayName,
    email: callerEmail,
    role: invData.role,
    joined_at: FieldValue.serverTimestamp(),
    invited_by: invData.invited_by,
  });

  // Update invitation status
  batch.update(invRef, {
    status: 'accepted',
    accepted_at: FieldValue.serverTimestamp(),
  });

  // Add to user's farm_memberships array with account_id for cross-account access
  const userRef = db.collection('users').doc(uid);
  const userDoc = await userRef.get();
  const existingMemberships = (userDoc.exists ? userDoc.data()?.farm_memberships ?? [] : []) as Array<Record<string, unknown>>;
  const newMembership = {
    farm_id: data.farm_id,
    farm_name: farmName,
    account_id: data.account_id,
    role: invData.role,
    joined_at: FieldValue.serverTimestamp(),
    invited_by: invData.invited_by,
    is_active: true,
  };
  batch.update(userRef, {
    farm_memberships: [...existingMemberships, newMembership],
  });

  await batch.commit();

  // Set team_accounts custom claim so Firestore rules + resolveAccountId work
  try {
    const authAdmin = getAuth();
    const existingClaims = (await authAdmin.getUser(uid)).customClaims ?? {};
    const teamAccounts: string[] = existingClaims.team_accounts ?? [];
    if (!teamAccounts.includes(data.account_id)) {
      teamAccounts.push(data.account_id);
      await authAdmin.setCustomUserClaims(uid, { ...existingClaims, team_accounts: teamAccounts });
    }
  } catch { /* custom claims update failed — user can still access via callable __account_id */ }

  return { success: true };
});
