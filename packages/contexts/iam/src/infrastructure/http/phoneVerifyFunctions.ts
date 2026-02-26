import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import { FirestoreUserRepository } from '../persistence/FirestoreUserRepository';
import { FirestoreAuditLogger } from '../persistence/FirestoreAuditLogger';
import { FirestorePhoneVerificationStore } from '../persistence/FirestorePhoneVerificationStore';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';
import { WorkOSMfaProvider } from '../external/WorkOSMfaProvider';
import { VerifyPhoneHandler } from '../../application/commands/VerifyPhoneHandler';
import { AuthError, UserNotFoundError, PhoneVerificationError } from '../../domain/errors/AuthError';

const workosApiKey = defineString('WORKOS_API_KEY');

/**
 * Returns the WorkOS user ID from Firebase Auth custom claims.
 * Firestore `users` collection is keyed by WorkOS UID, not Firebase UID.
 */
function requireAuth(request: CallableRequest): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const workosUserId = request.auth.token?.workos_user_id as string | undefined;
  if (!workosUserId) {
    throw new HttpsError('failed-precondition', 'User profile not fully provisioned');
  }
  return workosUserId;
}

function createHandler(): VerifyPhoneHandler {
  const db = getFirestore();
  const auth = getAuth();

  return new VerifyPhoneHandler(
    new FirestoreUserRepository(db),
    new WorkOSMfaProvider(workosApiKey.value()),
    new WorkOSAuthProvider(workosApiKey.value(), auth),
    new FirestoreAuditLogger(db),
    new FirestorePhoneVerificationStore(db),
  );
}

export const sendPhoneVerification = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);

    const data = request.data as { phoneNumber?: string; phone_number?: string };
    const phoneNumber = data.phoneNumber || data.phone_number;
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      throw new HttpsError('invalid-argument', 'phone_number is required');
    }

    const ipAddress = request.rawRequest?.ip || 'unknown';
    const userAgent = request.rawRequest?.headers['user-agent'] || 'unknown';

    const handler = createHandler();

    try {
      const result = await handler.send({
        uid,
        phoneNumber,
        ipAddress,
        userAgent,
      });

      return { challenge_id: result.challengeId };
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      if (error instanceof PhoneVerificationError) {
        throw new HttpsError('internal', error.message);
      }
      if (error instanceof AuthError) {
        throw new HttpsError('invalid-argument', error.message);
      }
      console.error('sendPhoneVerification error:', error);
      throw new HttpsError('internal', 'Failed to send verification');
    }
  },
);

export const confirmPhoneVerification = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);
    const firebaseUid = request.auth!.uid;

    const confirmData = request.data as { challengeId?: string; challenge_id?: string; code?: string };
    const challengeId = confirmData.challengeId || confirmData.challenge_id;
    const code = confirmData.code;
    if (!challengeId || typeof challengeId !== 'string') {
      throw new HttpsError('invalid-argument', 'challengeId is required');
    }
    if (!code || typeof code !== 'string') {
      throw new HttpsError('invalid-argument', 'code is required');
    }

    const ipAddress = request.rawRequest?.ip || 'unknown';
    const userAgent = request.rawRequest?.headers['user-agent'] || 'unknown';

    const handler = createHandler();

    try {
      const result = await handler.confirm({
        uid,
        firebaseUid,
        challengeId,
        code,
        ipAddress,
        userAgent,
      });

      return { verified: result.verified };
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      if (error instanceof PhoneVerificationError) {
        throw new HttpsError('failed-precondition', error.message);
      }
      if (error instanceof AuthError) {
        throw new HttpsError('invalid-argument', error.message);
      }
      console.error('confirmPhoneVerification error:', error);
      throw new HttpsError('internal', 'Failed to confirm verification');
    }
  },
);
