import type { Timestamp } from '@meteotrack/shared-kernel';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type {
  UserType,
  StaffRole,
  PartnerType,
  VerificationLevel,
  AuthMethod,
  AccountStatus,
  TrustedDevice,
} from '../../domain/entities/User';
import { UserNotFoundError } from '../../domain/errors/AuthError';

export interface UserProfileDto {
  readonly uid: string;
  readonly email: string;
  readonly phone?: string;
  readonly phoneVerified: boolean;
  readonly verificationLevel: VerificationLevel;
  readonly userType: UserType;
  readonly staffRole?: StaffRole;
  readonly partnerType?: PartnerType;
  readonly displayName: string;
  readonly photoUrl?: string;
  readonly authMethod: AuthMethod;
  readonly accountStatus: AccountStatus;
  readonly mfaEnabled: boolean;
  readonly trustedDevices: ReadonlyArray<TrustedDevice>;
  readonly farmMemberships: ReadonlyArray<{
    farmId: string;
    farmName: string;
    role: string;
    joinedAt: Timestamp;
    invitedBy?: string;
    isActive: boolean;
  }>;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly lastLoginAt: Timestamp;
}

export interface GetUserProfileQuery {
  readonly uid: string;
}

export class GetUserProfileHandler {
  constructor(
    private readonly userRepository: UserRepository,
  ) {}

  async execute(query: GetUserProfileQuery): Promise<UserProfileDto> {
    const user = await this.userRepository.findById(query.uid);
    if (!user) {
      throw new UserNotFoundError(query.uid);
    }

    return {
      uid: user.id,
      email: user.email.value,
      phone: user.phone?.value,
      phoneVerified: user.phoneVerified,
      verificationLevel: user.verificationLevel,
      userType: user.userType,
      staffRole: user.staffRole,
      partnerType: user.partnerType,
      displayName: user.displayName,
      photoUrl: user.photoUrl,
      authMethod: user.authMethod,
      accountStatus: user.accountStatus,
      mfaEnabled: user.mfaEnabled,
      trustedDevices: user.trustedDevices,
      farmMemberships: user.farmMemberships.map((m) => ({
        farmId: m.farmId,
        farmName: m.farmName,
        role: m.role,
        joinedAt: m.joinedAt,
        invitedBy: m.invitedBy,
        isActive: m.isActive,
      })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
    };
  }
}
