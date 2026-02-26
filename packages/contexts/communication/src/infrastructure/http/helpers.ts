import { HttpsError, onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import type { UserId } from '@meteotrack/shared-kernel';
import { createUserId, DomainError, EntityNotFoundError } from '@meteotrack/shared-kernel';

/**
 * Require authenticated staff user with @getmeteotrack.com email.
 */
export function requireStaffComm(request: CallableRequest): UserId {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }

  const claims = request.auth.token;
  const email = claims.email as string | undefined;
  const userType = claims.user_type as string | undefined;

  if (userType !== 'staff') {
    throw new HttpsError('permission-denied', 'Communication access requires staff role');
  }

  if (!email || !email.endsWith('@getmeteotrack.com')) {
    throw new HttpsError('permission-denied', 'Communication access requires @getmeteotrack.com email');
  }

  return createUserId(request.auth.uid);
}

/**
 * Get a shared Firestore instance.
 */
export function getDb() {
  return getFirestore();
}

/**
 * Map Communication domain errors to appropriate HttpsError codes.
 */
export function mapCommError(err: unknown): never {
  if (err instanceof EntityNotFoundError) {
    throw new HttpsError('not-found', err.message, { code: err.code });
  }

  if (err instanceof DomainError) {
    throw new HttpsError('invalid-argument', err.message, { code: err.code });
  }

  if (err instanceof HttpsError) {
    throw err;
  }

  if (err instanceof Error) {
    throw new HttpsError('internal', err.message);
  }

  throw new HttpsError('internal', 'Unknown error');
}

/**
 * Secrets needed by voice/messaging adapters and AI services.
 * Firebase auto-injects these into process.env at runtime.
 */
const FUNCTION_SECRETS = [
  'VONAGE_API_KEY',
  'VONAGE_API_SECRET',
  'VONAGE_APPLICATION_ID',
  'VONAGE_FROM_NUMBER',
  'ANTHROPIC_API_KEY',
  'DEEPGRAM_API_KEY',
  'ELEVENLABS_API_KEY',
];

/**
 * Helper to create callable functions with consistent configuration.
 * Includes secrets so the DI container can wire real adapters.
 */
export function createFunction<TResponse>(
  handler: (request: CallableRequest) => Promise<TResponse>,
) {
  return onCall({ region: 'europe-west1', secrets: FUNCTION_SECRETS }, handler);
}
