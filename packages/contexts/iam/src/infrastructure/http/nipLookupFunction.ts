import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getFirestore } from '../persistence/FirebaseInit';
import { MockGusProvider } from '../external/MockGusProvider';
import { LookupNipHandler } from '../../application/queries/LookupNipHandler';
import { InvalidNipError, NipLookupError } from '../../domain/errors/AuthError';

function requireAuth(request: CallableRequest): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  return request.auth.uid;
}

export const nipLookup = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    requireAuth(request);

    const { nip } = request.data as { nip?: string };
    if (!nip || typeof nip !== 'string') {
      throw new HttpsError('invalid-argument', 'nip is required');
    }

    const db = getFirestore();
    const provider = new MockGusProvider(db);
    const handler = new LookupNipHandler(provider);

    try {
      const result = await handler.execute({ nip });
      return result;
    } catch (error) {
      if (error instanceof InvalidNipError) {
        throw new HttpsError('invalid-argument', error.message);
      }
      if (error instanceof NipLookupError) {
        throw new HttpsError('not-found', error.message);
      }
      console.error('NIP lookup error:', error);
      throw new HttpsError('internal', 'Failed to lookup NIP');
    }
  },
);
