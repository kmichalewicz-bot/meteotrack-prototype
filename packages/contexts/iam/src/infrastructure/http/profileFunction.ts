import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { getFirestore } from '../persistence/FirebaseInit';
import { FirestoreUserRepository } from '../persistence/FirestoreUserRepository';
import { GetUserProfileHandler } from '../../application/queries/GetUserProfileHandler';
import { UserNotFoundError } from '../../domain/errors/AuthError';

function requireAuth(request: CallableRequest): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  return request.auth.uid;
}

function requireStaffAdmin(request: CallableRequest): string {
  const uid = requireAuth(request);
  const claims = request.auth!.token;
  if (claims.user_type !== 'staff' || claims.staff_role !== 'admin') {
    throw new HttpsError('permission-denied', 'Staff admin access required');
  }
  return uid;
}

export const getProfile = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    const callerUid = requireAuth(request);

    const { uid: targetUid } = request.data as { uid?: string };
    const lookupUid = targetUid || callerUid;

    if (lookupUid !== callerUid) {
      requireStaffAdmin(request);
    }

    const db = getFirestore();
    const userRepository = new FirestoreUserRepository(db);
    const handler = new GetUserProfileHandler(userRepository);

    try {
      const profile = await handler.execute({ uid: lookupUid });
      return profile;
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        throw new HttpsError('not-found', error.message);
      }
      console.error('getProfile error:', error);
      throw new HttpsError('internal', 'Failed to get profile');
    }
  },
);
