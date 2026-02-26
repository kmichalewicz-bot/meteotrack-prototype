import { createTimestamp } from '@meteotrack/shared-kernel';
import type { UserRepository } from '../../domain/ports/driven/UserRepository';
import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';
import { UserNotFoundError } from '../../domain/errors/AuthError';

export interface UpdateUserProfileCommand {
  readonly uid: string;
  readonly displayName: string;
  readonly photoUrl?: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export class UpdateUserProfileHandler {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly auditLogger: AuditLogger,
  ) {}

  async execute(command: UpdateUserProfileCommand): Promise<void> {
    const user = await this.userRepository.findById(command.uid);
    if (!user) {
      throw new UserNotFoundError(command.uid);
    }

    const now = createTimestamp();
    user.updateProfile(command.displayName, command.photoUrl, now);
    await this.userRepository.save(user);

    await this.auditLogger.log({
      uid: command.uid,
      eventType: 'profile_updated',
      ipAddress: command.ipAddress,
      userAgent: command.userAgent,
      metadata: {
        displayName: command.displayName,
      },
    });
  }
}
