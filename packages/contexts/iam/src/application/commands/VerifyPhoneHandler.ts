import { createTimestamp } from '@meteotrack/shared-kernel';
import { PhoneNumber } from '../../domain/value-objects/PhoneNumber';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type { MfaProvider } from '../../domain/ports/driven/MfaProvider';
import type { AuthProvider } from '../../domain/ports/driven/AuthProvider';
import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';
import type {
  VerifyPhone,
  SendPhoneVerificationCommand,
  SendPhoneVerificationResult,
  ConfirmPhoneVerificationCommand,
  ConfirmPhoneVerificationResult,
} from '../../domain/ports/driving/VerifyPhone';
import { UserNotFoundError, PhoneVerificationError } from '../../domain/errors/AuthError';

export interface PhoneVerificationStore {
  save(challengeId: string, data: PhoneVerificationData): Promise<void>;
  find(challengeId: string): Promise<PhoneVerificationData | null>;
  delete(challengeId: string): Promise<void>;
}

export interface PhoneVerificationData {
  readonly uid: string;
  readonly phoneNumber: string;
  readonly factorId: string;
  readonly challengeId: string;
  readonly createdAt: number;
}

export class VerifyPhoneHandler implements VerifyPhone {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly mfaProvider: MfaProvider,
    private readonly authProvider: AuthProvider,
    private readonly auditLogger: AuditLogger,
    private readonly verificationStore: PhoneVerificationStore,
  ) {}

  async send(command: SendPhoneVerificationCommand): Promise<SendPhoneVerificationResult> {
    const { uid, phoneNumber: rawPhone, ipAddress, userAgent } = command;

    const user = await this.userRepository.findById(uid);
    if (!user) {
      throw new UserNotFoundError(uid);
    }

    const phoneNumber = PhoneNumber.create(rawPhone);

    let enrollment;
    try {
      enrollment = await this.mfaProvider.enrollFactor(phoneNumber.value);
    } catch (error) {
      await this.auditLogger.log({
        uid,
        eventType: 'phone_verification_failed',
        ipAddress,
        userAgent,
        metadata: { error: String(error), phase: 'enroll' },
      });
      throw new PhoneVerificationError('Failed to enroll phone factor');
    }

    await this.verificationStore.save(enrollment.challengeId, {
      uid,
      phoneNumber: phoneNumber.value,
      factorId: enrollment.factorId,
      challengeId: enrollment.challengeId,
      createdAt: Date.now(),
    });

    await this.auditLogger.log({
      uid,
      eventType: 'phone_verification_sent',
      ipAddress,
      userAgent,
      metadata: { phone: phoneNumber.value },
    });

    return { challengeId: enrollment.challengeId };
  }

  async confirm(command: ConfirmPhoneVerificationCommand): Promise<ConfirmPhoneVerificationResult> {
    const { uid, firebaseUid, challengeId, code, ipAddress, userAgent } = command;

    const verificationData = await this.verificationStore.find(challengeId);
    if (!verificationData) {
      throw new PhoneVerificationError('Verification challenge not found or expired');
    }

    if (verificationData.uid !== uid) {
      throw new PhoneVerificationError('Challenge does not belong to this user');
    }

    const maxAgeMs = 10 * 60 * 1000;
    if (Date.now() - verificationData.createdAt > maxAgeMs) {
      await this.verificationStore.delete(challengeId);
      throw new PhoneVerificationError('Verification code has expired');
    }

    let verified: boolean;
    try {
      verified = await this.mfaProvider.verifyChallenge(challengeId, code);
    } catch (error) {
      await this.auditLogger.log({
        uid,
        eventType: 'phone_verification_failed',
        ipAddress,
        userAgent,
        metadata: { error: String(error), phase: 'verify' },
      });
      throw new PhoneVerificationError('Failed to verify code');
    }

    if (!verified) {
      await this.auditLogger.log({
        uid,
        eventType: 'phone_verification_failed',
        ipAddress,
        userAgent,
        metadata: { reason: 'invalid_code' },
      });
      return { verified: false };
    }

    const user = await this.userRepository.findById(uid);
    if (!user) {
      throw new UserNotFoundError(uid);
    }

    const phone = PhoneNumber.create(verificationData.phoneNumber);
    const now = createTimestamp();
    user.verifyPhone(phone, now);

    await this.userRepository.save(user);

    await this.authProvider.setCustomClaims(firebaseUid, {
      user_type: user.userType,
      verification_level: user.verificationLevel,
      phone_verified: true,
    });

    await this.verificationStore.delete(challengeId);

    await this.auditLogger.log({
      uid,
      eventType: 'phone_verification_success',
      ipAddress,
      userAgent,
      metadata: { phone: verificationData.phoneNumber },
    });

    await this.auditLogger.log({
      uid,
      eventType: 'verification_level_changed',
      ipAddress,
      userAgent,
      metadata: { from: 'basic', to: 'full' },
    });

    return { verified: true };
  }
}
