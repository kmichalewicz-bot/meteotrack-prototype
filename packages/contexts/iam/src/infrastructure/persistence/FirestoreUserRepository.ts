import type * as admin from 'firebase-admin';
import type { Timestamp } from '@meteotrack/shared-kernel';
import { User } from '../../domain/entities/User';
import type {
  UserType,
  StaffRole,
  PartnerType,
  VerificationLevel,
  AuthMethod,
  AccountStatus,
  TrustedDevice,
} from '../../domain/entities/User';
import { Email } from '../../domain/value-objects/Email';
import { PhoneNumber } from '../../domain/value-objects/PhoneNumber';
import { FarmMembership } from '../../domain/value-objects/FarmMembership';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';

interface UserDocument {
  email: string;
  phone?: string;
  phone_verified: boolean;
  verification_level: VerificationLevel;
  user_type: UserType;
  staff_role?: StaffRole;
  partner_type?: PartnerType;
  display_name: string;
  photo_url?: string;
  auth_method: AuthMethod;
  account_status: AccountStatus;
  mfa_enabled: boolean;
  trusted_devices: TrustedDeviceDoc[];
  farm_memberships: FarmMembershipDoc[];
  created_at: admin.firestore.Timestamp;
  updated_at: admin.firestore.Timestamp;
  last_login_at: admin.firestore.Timestamp;
}

interface TrustedDeviceDoc {
  device_id: string;
  device_name: string;
  device_type: 'mobile' | 'desktop' | 'tablet';
  browser?: string;
  os?: string;
  ip_address: string;
  trusted_at: admin.firestore.Timestamp;
  last_used_at: admin.firestore.Timestamp;
  is_current: boolean;
}

interface FarmMembershipDoc {
  farm_id: string;
  farm_name: string;
  account_id?: string;
  role: 'owner' | 'manager' | 'worker' | 'viewer';
  joined_at: admin.firestore.Timestamp;
  invited_by?: string;
  is_active: boolean;
}

export class FirestoreUserRepository implements UserRepository {
  private readonly COLLECTION = 'users';
  private readonly PARTNER_DOMAINS_COLLECTION = 'partner_domains';

  constructor(
    private readonly db: admin.firestore.Firestore,
  ) {}

  async findById(uid: string): Promise<User | null> {
    const doc = await this.db.collection(this.COLLECTION).doc(uid).get();
    if (!doc.exists) {
      return null;
    }
    return this.toDomain(doc.id, doc.data() as UserDocument);
  }

  async findByEmail(email: string): Promise<User | null> {
    const snapshot = await this.db
      .collection(this.COLLECTION)
      .where('email', '==', email.toLowerCase())
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    return this.toDomain(doc.id, doc.data() as UserDocument);
  }

  async save(user: User): Promise<void> {
    const data = this.toDocument(user);
    await this.db.collection(this.COLLECTION).doc(user.id).set(data, { merge: true });
  }

  async findPartnerDomains(): Promise<string[]> {
    const snapshot = await this.db.collection(this.PARTNER_DOMAINS_COLLECTION).get();
    return snapshot.docs.map((doc) => doc.id);
  }

  private toDomain(uid: string, doc: UserDocument): User {
    const email = Email.create(doc.email);
    const phone = doc.phone ? PhoneNumber.create(doc.phone) : undefined;

    const farmMemberships = (doc.farm_memberships || []).map((m) =>
      FarmMembership.create({
        farmId: m.farm_id,
        farmName: m.farm_name,
        accountId: m.account_id,
        role: m.role,
        joinedAt: this.firestoreTimestampToPlain(m.joined_at),
        invitedBy: m.invited_by,
        isActive: m.is_active,
      }),
    );

    const trustedDevices: TrustedDevice[] = (doc.trusted_devices || []).map((d) => ({
      deviceId: d.device_id,
      deviceName: d.device_name,
      deviceType: d.device_type,
      browser: d.browser,
      os: d.os,
      ipAddress: d.ip_address,
      trustedAt: this.firestoreTimestampToPlain(d.trusted_at),
      lastUsedAt: this.firestoreTimestampToPlain(d.last_used_at),
      isCurrent: d.is_current,
    }));

    return User.reconstitute(uid, {
      email,
      phone,
      phoneVerified: doc.phone_verified,
      verificationLevel: doc.verification_level,
      userType: doc.user_type,
      staffRole: doc.staff_role,
      partnerType: doc.partner_type,
      displayName: doc.display_name,
      photoUrl: doc.photo_url,
      authMethod: doc.auth_method,
      accountStatus: doc.account_status,
      mfaEnabled: doc.mfa_enabled,
      trustedDevices,
      farmMemberships,
      createdAt: this.firestoreTimestampToPlain(doc.created_at),
      updatedAt: this.firestoreTimestampToPlain(doc.updated_at),
      lastLoginAt: this.firestoreTimestampToPlain(doc.last_login_at),
    });
  }

  private toDocument(user: User): Record<string, unknown> {
    const farmMemberships: FarmMembershipDoc[] = user.farmMemberships.map((m) => ({
      farm_id: m.farmId,
      farm_name: m.farmName,
      account_id: m.accountId,
      role: m.role,
      joined_at: this.plainToFirestoreTimestamp(m.joinedAt),
      invited_by: m.invitedBy,
      is_active: m.isActive,
    }));

    const trustedDevices: TrustedDeviceDoc[] = user.trustedDevices.map((d) => ({
      device_id: d.deviceId,
      device_name: d.deviceName,
      device_type: d.deviceType,
      browser: d.browser,
      os: d.os,
      ip_address: d.ipAddress,
      trusted_at: this.plainToFirestoreTimestamp(d.trustedAt),
      last_used_at: this.plainToFirestoreTimestamp(d.lastUsedAt),
      is_current: d.isCurrent,
    }));

    const doc: Record<string, unknown> = {
      email: user.email.value,
      phone_verified: user.phoneVerified,
      verification_level: user.verificationLevel,
      user_type: user.userType,
      display_name: user.displayName,
      auth_method: user.authMethod,
      account_status: user.accountStatus,
      mfa_enabled: user.mfaEnabled,
      trusted_devices: trustedDevices,
      farm_memberships: farmMemberships,
      created_at: this.plainToFirestoreTimestamp(user.createdAt),
      updated_at: this.plainToFirestoreTimestamp(user.updatedAt),
      last_login_at: this.plainToFirestoreTimestamp(user.lastLoginAt),
    };

    if (user.phone) {
      doc.phone = user.phone.value;
    }
    if (user.photoUrl) {
      doc.photo_url = user.photoUrl;
    }
    if (user.staffRole) {
      doc.staff_role = user.staffRole;
    }
    if (user.partnerType) {
      doc.partner_type = user.partnerType;
    }

    return doc;
  }

  private firestoreTimestampToPlain(ts: admin.firestore.Timestamp): Timestamp {
    if (!ts || typeof ts.seconds !== 'number') {
      const now = new Date();
      return {
        seconds: Math.floor(now.getTime() / 1000),
        nanoseconds: (now.getTime() % 1000) * 1_000_000,
      };
    }
    return { seconds: ts.seconds, nanoseconds: ts.nanoseconds };
  }

  private plainToFirestoreTimestamp(ts: Timestamp): admin.firestore.Timestamp {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Timestamp: FsTimestamp } = require('firebase-admin/firestore');
    return new FsTimestamp(ts.seconds, ts.nanoseconds);
  }
}
