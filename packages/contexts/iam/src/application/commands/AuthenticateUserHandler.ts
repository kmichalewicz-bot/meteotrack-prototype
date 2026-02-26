import { createTimestamp } from '@meteotrack/shared-kernel';
import { User } from '../../domain/entities/User';
import type { UserType } from '../../domain/entities/User';
import { Email } from '../../domain/value-objects/Email';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type { AuthProvider } from '../../domain/ports/driven/AuthProvider';
import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';
import type {
  AuthenticateUser,
  AuthenticateUserCommand,
  AuthenticateUserResult,
} from '../../domain/ports/driving/AuthenticateUser';
import { AuthenticationFailedError } from '../../domain/errors/AuthError';

export class AuthenticateUserHandler implements AuthenticateUser {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authProvider: AuthProvider,
    private readonly auditLogger: AuditLogger,
    private readonly workosClientId: string,
  ) {}

  async execute(command: AuthenticateUserCommand): Promise<AuthenticateUserResult> {
    const { code, ipAddress, userAgent } = command;

    let authenticatedUser;
    try {
      authenticatedUser = await this.authProvider.exchangeCode(code, this.workosClientId);
    } catch (error) {
      await this.auditLogger.log({
        uid: 'unknown',
        eventType: 'login_failed',
        ipAddress,
        userAgent,
        metadata: { error: String(error) },
      });
      throw new AuthenticationFailedError('Invalid or expired authorization code');
    }

    return this.processAuthenticatedUser(authenticatedUser, ipAddress, userAgent);
  }

  /**
   * Process an already-authenticated user (from Magic Auth headless flow).
   * Creates/updates user in Firestore and returns Firebase custom token.
   */
  async executeWithUser(
    authenticatedUser: import('../../domain/ports/driven/AuthProvider').AuthenticatedUser,
    ipAddress: string,
    userAgent: string,
  ): Promise<AuthenticateUserResult> {
    return this.processAuthenticatedUser(authenticatedUser, ipAddress, userAgent);
  }

  private async processAuthenticatedUser(
    authenticatedUser: import('../../domain/ports/driven/AuthProvider').AuthenticatedUser,
    ipAddress: string,
    userAgent: string,
  ): Promise<AuthenticateUserResult> {
    const email = Email.create(authenticatedUser.email);
    const now = createTimestamp();

    const existingUser = await this.userRepository.findById(authenticatedUser.workosUserId);
    let isNewUser = false;

    let user: User;

    if (existingUser) {
      user = existingUser;
      user.recordLogin(now, ipAddress, userAgent);
    } else {
      isNewUser = true;
      const userType = await this.detectUserType(email);
      const displayName = this.buildDisplayName(
        authenticatedUser.firstName,
        authenticatedUser.lastName,
        authenticatedUser.email,
      );
      const staffRole = userType === 'staff' ? 'support' : undefined;

      user = User.register(
        authenticatedUser.workosUserId,
        email,
        displayName,
        userType,
        'magic_link',
        now,
        staffRole,
      );
    }

    await this.userRepository.save(user);

    // WorkOS UIDs (e.g. 'user_01...') are NOT valid Firebase Auth UIDs.
    // Ensure a Firebase Auth user exists by email and get the Firebase UID.
    const firebaseUid = await this.authProvider.ensureFirebaseUserByEmail(
      authenticatedUser.email,
      authenticatedUser.workosUserId,
    );

    const claims: Record<string, unknown> = {
      user_type: user.userType,
      verification_level: user.verificationLevel,
      phone_verified: user.phoneVerified,
      workos_user_id: user.id,
    };

    if (user.staffRole) {
      claims.staff_role = user.staffRole;
    }
    if (user.partnerType) {
      claims.partner_type = user.partnerType;
    }

    await this.authProvider.setCustomClaims(firebaseUid, claims);
    const token = await this.authProvider.createCustomToken(firebaseUid, claims);

    await this.auditLogger.log({
      uid: user.id,
      eventType: 'login_success',
      ipAddress,
      userAgent,
      metadata: {
        auth_method: 'magic_link',
        is_new_user: isNewUser,
        user_type: user.userType,
        firebase_uid: firebaseUid,
      },
    });

    return { token, uid: user.id, isNewUser };
  }

  private async detectUserType(email: Email): Promise<UserType> {
    if (email.isStaffEmail()) {
      return 'staff';
    }

    const partnerDomains = await this.userRepository.findPartnerDomains();
    if (partnerDomains.includes(email.domain)) {
      return 'partner';
    }

    return 'farmer';
  }

  private buildDisplayName(
    firstName: string | undefined,
    lastName: string | undefined,
    email: string,
  ): string {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    return email.split('@')[0];
  }
}
