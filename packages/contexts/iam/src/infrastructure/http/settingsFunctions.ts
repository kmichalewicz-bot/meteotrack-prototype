import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import { FirestoreUserRepository } from '../persistence/FirestoreUserRepository';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';
import { FirestoreAuditLogger } from '../persistence/FirestoreAuditLogger';
import { UpdateUserProfileHandler } from '../../application/commands/UpdateUserProfileHandler';
import { RequestEmailChangeHandler } from '../../application/commands/RequestEmailChangeHandler';
import { ConfirmEmailChangeHandler } from '../../application/commands/ConfirmEmailChangeHandler';
import { UserNotFoundError, AuthenticationFailedError } from '../../domain/errors/AuthError';

const workosApiKey = defineString('WORKOS_API_KEY');
const workosClientId = defineString('WORKOS_CLIENT_ID');

function requireAuth(request: CallableRequest): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  return request.auth.uid;
}

function getIpAndUa(request: CallableRequest) {
  return {
    ipAddress: request.rawRequest?.ip ?? 'unknown',
    userAgent: request.rawRequest?.headers?.['user-agent'] ?? 'unknown',
  };
}

// ---------------------------------------------------------------------------
// updateUserProfile
// ---------------------------------------------------------------------------

export const updateUserProfile = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);
    const { ipAddress, userAgent } = getIpAndUa(request);

    const data = request.data as {
      display_name: string;
      photo_url?: string;
    };

    if (!data.display_name?.trim()) {
      throw new HttpsError('invalid-argument', 'Nazwa wyswietlana jest wymagana');
    }

    const db = getFirestore();
    const userRepo = new FirestoreUserRepository(db);
    const auditLogger = new FirestoreAuditLogger(db);

    const handler = new UpdateUserProfileHandler(userRepo, auditLogger);

    try {
      await handler.execute({
        uid,
        displayName: data.display_name.trim(),
        photoUrl: data.photo_url,
        ipAddress,
        userAgent,
      });
      return { success: true };
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      console.error('updateUserProfile error:', error);
      throw new HttpsError('internal', 'Nie udalo sie zaktualizowac profilu');
    }
  },
);

// ---------------------------------------------------------------------------
// requestEmailChange
// ---------------------------------------------------------------------------

export const requestEmailChange = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);
    const { ipAddress, userAgent } = getIpAndUa(request);

    const data = request.data as { new_email: string };

    if (!data.new_email?.trim()) {
      throw new HttpsError('invalid-argument', 'Nowy email jest wymagany');
    }

    const db = getFirestore();
    const userRepo = new FirestoreUserRepository(db);
    const auth = getAuth();
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
    const auditLogger = new FirestoreAuditLogger(db);

    const handler = new RequestEmailChangeHandler(userRepo, authProvider, auditLogger);

    try {
      const result = await handler.execute({
        uid,
        newEmail: data.new_email.trim(),
        ipAddress,
        userAgent,
      });
      return result;
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      console.error('requestEmailChange error:', error);
      throw new HttpsError('internal', 'Nie udalo sie wyslac kodu weryfikacyjnego');
    }
  },
);

// ---------------------------------------------------------------------------
// confirmEmailChange
// ---------------------------------------------------------------------------

export const confirmEmailChange = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);
    const { ipAddress, userAgent } = getIpAndUa(request);

    const data = request.data as { new_email: string; code: string };

    if (!data.new_email?.trim() || !data.code?.trim()) {
      throw new HttpsError('invalid-argument', 'Email i kod sa wymagane');
    }

    const db = getFirestore();
    const userRepo = new FirestoreUserRepository(db);
    const auth = getAuth();
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
    const auditLogger = new FirestoreAuditLogger(db);

    const handler = new ConfirmEmailChangeHandler(userRepo, authProvider, auditLogger);

    try {
      const result = await handler.execute({
        uid,
        firebaseUid: request.auth!.uid,
        newEmail: data.new_email.trim(),
        code: data.code.trim(),
        clientId: workosClientId.value(),
        ipAddress,
        userAgent,
      });
      return result;
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      if (error instanceof AuthenticationFailedError) {
        throw new HttpsError('unauthenticated', 'Nieprawidlowy kod weryfikacyjny');
      }
      console.error('confirmEmailChange error:', error);
      throw new HttpsError('internal', 'Nie udalo sie potwierdzic zmiany emaila');
    }
  },
);
