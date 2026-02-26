import type * as admin from 'firebase-admin';
import type {
  PhoneVerificationStore,
  PhoneVerificationData,
} from '../../application/commands/VerifyPhoneHandler';

export class FirestorePhoneVerificationStore implements PhoneVerificationStore {
  private readonly COLLECTION = 'phone_verifications';

  constructor(
    private readonly db: admin.firestore.Firestore,
  ) {}

  async save(challengeId: string, data: PhoneVerificationData): Promise<void> {
    await this.db.collection(this.COLLECTION).doc(challengeId).set({
      uid: data.uid,
      phone_number: data.phoneNumber,
      factor_id: data.factorId,
      challenge_id: data.challengeId,
      created_at: data.createdAt,
    });
  }

  async find(challengeId: string): Promise<PhoneVerificationData | null> {
    const doc = await this.db.collection(this.COLLECTION).doc(challengeId).get();
    if (!doc.exists) {
      return null;
    }

    const data = doc.data()!;
    return {
      uid: data.uid,
      phoneNumber: data.phone_number,
      factorId: data.factor_id,
      challengeId: data.challenge_id,
      createdAt: data.created_at,
    };
  }

  async delete(challengeId: string): Promise<void> {
    await this.db.collection(this.COLLECTION).doc(challengeId).delete();
  }
}
