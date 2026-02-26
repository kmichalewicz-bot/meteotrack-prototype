import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineString } from 'firebase-functions/params';
import { FieldValue } from 'firebase-admin/firestore';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';

const workosApiKey = defineString('WORKOS_API_KEY');

// ---------------------------------------------------------------------------
// adminReconcileWorkOSSync — Weekly WorkOS ↔ Firebase reconciliation
// Runs every Sunday at 03:00 UTC. Reports only — does NOT auto-fix.
// ---------------------------------------------------------------------------

export const adminReconcileWorkOSSync = onSchedule(
  {
    schedule: 'every sunday 03:00',
    region: 'europe-west1',
    timeoutSeconds: 540,
    memory: '1GiB',
  },
  async () => {
    const db = getFirestore();
    const auth = getAuth();
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);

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

    // 2. Collect Firestore users with active/suspended status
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

    // 3. Build index: workos_user_id → firestore uid
    const workosIdToUid = new Map<string, string>();
    for (const [uid, data] of firestoreUsers) {
      if (data.workos_user_id) {
        workosIdToUid.set(data.workos_user_id, uid);
      }
    }

    // 4. Reconcile
    const batch = db.batch();
    let synced = 0;
    let orphansFound = 0;
    const now = FieldValue.serverTimestamp();

    for (const [workosId, workosUser] of workosUsers) {
      const firestoreUid = workosIdToUid.get(workosId);

      if (firestoreUid) {
        const fsUser = firestoreUsers.get(firestoreUid)!;
        const mismatches: string[] = [];
        if (fsUser.email.toLowerCase() !== workosUser.email.toLowerCase()) {
          mismatches.push('email_differs');
        }

        const ref = db.collection('user_sync_status').doc(firestoreUid);
        if (mismatches.length > 0) {
          batch.set(ref, {
            workos_user_id: workosId,
            firebase_auth_exists: true,
            firestore_exists: true,
            workos_exists: true,
            sync_status: 'mismatch',
            mismatch_details: mismatches,
            email: fsUser.email,
            last_checked_at: now,
          });
          orphansFound++;
        } else {
          batch.set(ref, {
            workos_user_id: workosId,
            firebase_auth_exists: true,
            firestore_exists: true,
            workos_exists: true,
            sync_status: 'synced',
            mismatch_details: [],
            email: fsUser.email,
            last_checked_at: now,
          });
          synced++;
        }
      } else {
        // WorkOS orphan
        const orphanRef = db.collection('user_sync_status').doc(`workos_${workosId}`);
        batch.set(orphanRef, {
          workos_user_id: workosId,
          firebase_auth_exists: false,
          firestore_exists: false,
          workos_exists: true,
          sync_status: 'workos_orphan',
          mismatch_details: [],
          email: workosUser.email,
          last_checked_at: now,
        });
        orphansFound++;
      }
    }

    // Check Firebase orphans
    for (const [uid, fsUser] of firestoreUsers) {
      if (fsUser.workos_user_id && !workosUsers.has(fsUser.workos_user_id)) {
        const ref = db.collection('user_sync_status').doc(uid);
        batch.set(ref, {
          workos_user_id: fsUser.workos_user_id,
          firebase_auth_exists: true,
          firestore_exists: true,
          workos_exists: false,
          sync_status: 'firebase_orphan',
          mismatch_details: [],
          email: fsUser.email,
          last_checked_at: now,
        });
        orphansFound++;
      }
    }

    await batch.commit();

    // Save scan report
    await db.collection('admin_reports').add({
      type: 'workos_sync_scan',
      triggered_by: 'scheduled',
      firebase_count: firestoreUsers.size,
      workos_count: workosUsers.size,
      synced,
      orphans_found: orphansFound,
      created_at: FieldValue.serverTimestamp(),
    });

    console.log(
      `[adminReconcileWorkOSSync] Scan complete: ${firestoreUsers.size} Firebase, ${workosUsers.size} WorkOS, ${synced} synced, ${orphansFound} orphans`,
    );
  },
);

// ---------------------------------------------------------------------------
// retentionCleanupScan — Weekly retention eligibility check
// Runs every Monday at 02:00 UTC. Flags accounts eligible for purge.
// Does NOT auto-purge — requires manual admin decision (GDPR).
// ---------------------------------------------------------------------------

export const retentionCleanupScan = onSchedule(
  {
    schedule: 'every monday 02:00',
    region: 'europe-west1',
    timeoutSeconds: 300,
  },
  async () => {
    const db = getFirestore();

    // Query all anonymized accounts
    const snapshot = await db.collection('users')
      .where('account_status', '==', 'anonymized')
      .get();

    const now = new Date();
    let totalAnonymized = 0;
    let newlyEligible = 0;
    let alreadyEligible = 0;

    for (const doc of snapshot.docs) {
      totalAnonymized++;
      const userData = doc.data();
      const retentionPolicy = userData.retention_policy;

      if (!retentionPolicy) continue;

      if (retentionPolicy.eligible_for_purge) {
        alreadyEligible++;
        continue;
      }

      // Check if retention period has passed
      const minRetentionDate = retentionPolicy.min_retention_until?.toDate
        ? retentionPolicy.min_retention_until.toDate()
        : retentionPolicy.min_retention_until?.seconds
          ? new Date(retentionPolicy.min_retention_until.seconds * 1000)
          : null;

      if (minRetentionDate && minRetentionDate <= now) {
        // Flag as eligible for purge
        await doc.ref.update({
          'retention_policy.eligible_for_purge': true,
          updated_at: FieldValue.serverTimestamp(),
        });
        newlyEligible++;
      }
    }

    // Save scan report
    await db.collection('admin_reports').add({
      type: 'retention_scan',
      triggered_by: 'scheduled',
      total_anonymized: totalAnonymized,
      newly_eligible: newlyEligible,
      already_eligible: alreadyEligible,
      created_at: FieldValue.serverTimestamp(),
    });

    console.log(
      `[retentionCleanupScan] Scan complete: ${totalAnonymized} anonymized, ${newlyEligible} newly eligible, ${alreadyEligible} already eligible`,
    );

    // Google Chat webhook notification (if any newly eligible)
    if (newlyEligible > 0) {
      const webhookUrl = process.env.GOOGLE_CHAT_WEBHOOK_URL;
      if (webhookUrl) {
        try {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: `🗂️ *Retention Scan*: ${newlyEligible} nowych kont kwalifikuje się do purge (łącznie ${alreadyEligible + newlyEligible} eligible). Sprawdź panel: /admin/users/retention`,
            }),
          });
        } catch (err) {
          console.error('[retentionCleanupScan] Google Chat webhook failed:', (err as Error).message);
        }
      }
    }
  },
);
