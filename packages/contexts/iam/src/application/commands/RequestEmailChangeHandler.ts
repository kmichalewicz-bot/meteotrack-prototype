import { createTimestamp } from '@meteotrack/shared-kernel';
import { Email } from '../../domain/value-objects/Email';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type { AuthProvider } from '../../domain/ports/driven/AuthProvider';
import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';
import { UserNotFoundError } from '../../domain/errors/AuthError';

export interface RequestEmailChangeCommand {
  readonly uid: string;
  readonly newEmail: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export interface RequestEmailChangeResult {
  readonly sent: boolean;
}

export class RequestEmailChangeHandler {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authProvider: AuthProvider,
    private readonly auditLogger: AuditLogger,
  ) {}

  async execute(command: RequestEmailChangeCommand): Promise<RequestEmailChangeResult> {
    const user = await this.userRepository.findById(command.uid);
    if (!user) {
      throw new UserNotFoundError(command.uid);
    }

    const newEmail = Email.create(command.newEmail);
    const now = createTimestamp();

    user.requestEmailChange(newEmail, now);

    await this.authProvider.sendMagicAuthCode(command.newEmail);

    await this.auditLogger.log({
      uid: command.uid,
      eventType: 'magic_link_sent',
      ipAddress: command.ipAddress,
      userAgent: command.userAgent,
      metadata: {
        purpose: 'email_change',
        newEmail: command.newEmail,
      },
    });

    return { sent: true };
  }
}
