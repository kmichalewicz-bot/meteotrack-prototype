export interface ConfigAuditLogger {
  log(
    uid: string,
    action: string,
    ipAddress: string,
    userAgent: string,
    metadata?: Record<string, unknown>,
  ): Promise<void>;
}
