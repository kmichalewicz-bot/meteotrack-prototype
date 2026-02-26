import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import { FirestoreUserRepository } from '../persistence/FirestoreUserRepository';
import { FirestoreAuditLogger } from '../persistence/FirestoreAuditLogger';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';
import { AuthenticateUserHandler } from '../../application/commands/AuthenticateUserHandler';
import { AuthError } from '../../domain/errors/AuthError';

const workosApiKey = defineString('WORKOS_API_KEY');
const workosClientId = defineString('WORKOS_CLIENT_ID');

/**
 * sendAuthCode — Sends a 6-digit Magic Auth code to user's email.
 * No authentication required (user is logging in).
 */
export const sendAuthCode = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const data = request.data as { email?: string };
    const email = data.email?.trim().toLowerCase();

    if (!email || typeof email !== 'string') {
      throw new HttpsError('invalid-argument', 'email is required');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpsError('invalid-argument', 'Invalid email format');
    }

    const db = getFirestore();
    const auth = getAuth();
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
    const auditLogger = new FirestoreAuditLogger(db);

    const ipAddress = request.rawRequest?.ip || 'unknown';
    const userAgent = request.rawRequest?.headers['user-agent'] || 'unknown';

    try {
      await authProvider.sendMagicAuthCode(email);

      await auditLogger.log({
        uid: email,
        eventType: 'magic_auth_code_sent',
        ipAddress,
        userAgent,
        metadata: { email },
      });

      return { sent: true };
    } catch (error) {
      console.error('sendAuthCode error:', error);
      await auditLogger.log({
        uid: email,
        eventType: 'magic_auth_code_failed',
        ipAddress,
        userAgent,
        metadata: { email, error: String(error) },
      });
      throw new HttpsError('internal', 'Failed to send authentication code');
    }
  },
);

/**
 * verifyAuthCode — Verifies the 6-digit code and returns a Firebase custom token.
 * No Firebase auth required (user is logging in with the code).
 */
export const verifyAuthCode = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const data = request.data as { email?: string; code?: string };
    const email = data.email?.trim().toLowerCase();
    const code = data.code?.trim();

    if (!email || typeof email !== 'string') {
      throw new HttpsError('invalid-argument', 'email is required');
    }
    if (!code || typeof code !== 'string' || code.length !== 6) {
      throw new HttpsError('invalid-argument', 'code must be a 6-digit string');
    }

    const db = getFirestore();
    const auth = getAuth();

    const userRepository = new FirestoreUserRepository(db);
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
    const auditLogger = new FirestoreAuditLogger(db);

    const ipAddress = request.rawRequest?.ip || 'unknown';
    const userAgent = request.rawRequest?.headers['user-agent'] || 'unknown';

    const handler = new AuthenticateUserHandler(
      userRepository,
      authProvider,
      auditLogger,
      workosClientId.value(),
    );

    try {
      // First: authenticate with WorkOS Magic Auth to get user profile
      const authenticatedUser = await authProvider.authenticateWithMagicAuth(
        email,
        code,
        workosClientId.value(),
      );

      // Then: use the same handler logic to create/update user + Firebase token
      // We need to create a custom token via the handler's user creation flow
      const result = await handler.executeWithUser(authenticatedUser, ipAddress, userAgent);

      return {
        token: result.token,
        is_new_user: result.isNewUser,
      };
    } catch (error) {
      if (error instanceof AuthError) {
        throw new HttpsError('unauthenticated', error.message);
      }
      console.error('verifyAuthCode error:', error);
      await auditLogger.log({
        uid: email,
        eventType: 'magic_auth_verify_failed',
        ipAddress,
        userAgent,
        metadata: { email, error: String(error) },
      });
      throw new HttpsError('unauthenticated', 'Invalid or expired code');
    }
  },
);
