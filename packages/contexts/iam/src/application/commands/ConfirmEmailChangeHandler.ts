import { createTimestamp } from '@meteotrack/shared-kernel';
import { Email } from '../../domain/value-objects/Email';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type { AuthProvider } from '../../domain/ports/driven/AuthProvider';
import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';
import { UserNotFoundError, AuthenticationFailedError } from '../../domain/errors/AuthError';

export interface ConfirmEmailChangeCommand {
  readonly uid: string;
  readonly firebaseUid: string;
  readonly newEmail: string;
  readonly code: string;
  readonly clientId: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export interface ConfirmEmailChangeResult {
  readonly confirmed: boolean;
}

export class ConfirmEmailChangeHandler {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authProvider: AuthProvider,
    private readonly auditLogger: AuditLogger,
  ) {}

  async execute(command: ConfirmEmailChangeCommand): Promise<ConfirmEmailChangeResult> {
    const user = await this.userRepository.findById(command.uid);
    if (!user) {
      throw new UserNotFoundError(command.uid);
    }

    const authenticated = await this.authProvider.authenticateWithMagicAuth(
      command.newEmail,
      command.code,
      command.clientId,
    );

    if (!authenticated) {
      await this.auditLogger.log({
        uid: command.uid,
        eventType: 'login_failed',
        ipAddress: command.ipAddress,
        userAgent: command.userAgent,
        metadata: { purpose: 'email_change', reason: 'invalid_code' },
      });
      throw new AuthenticationFailedError('invalid_magic_auth_code');
    }

    const newEmail = Email.create(command.newEmail);
    const now = createTimestamp();

    user.confirmEmailChange(newEmail, now);
    await this.userRepository.save(user);

    await this.authProvider.updateEmail(command.firebaseUid, command.newEmail);

    await this.auditLogger.log({
      uid: command.uid,
      eventType: 'profile_updated',
      ipAddress: command.ipAddress,
      userAgent: command.userAgent,
      metadata: {
        field: 'email',
        newEmail: command.newEmail,
      },
    });

    return { confirmed: true };
  }
}
