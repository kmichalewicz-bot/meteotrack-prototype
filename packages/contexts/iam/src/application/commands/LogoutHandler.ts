import type { AuditLogger } from '../../domain/ports/driven/AuditLogger';

export interface LogoutCommand {
  readonly uid: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export class LogoutHandler {
  constructor(
    private readonly auditLogger: AuditLogger,
  ) {}

  async execute(command: LogoutCommand): Promise<void> {
    const { uid, ipAddress, userAgent } = command;

    await this.auditLogger.log({
      uid,
      eventType: 'logout',
      ipAddress,
      userAgent,
    });
  }
}
