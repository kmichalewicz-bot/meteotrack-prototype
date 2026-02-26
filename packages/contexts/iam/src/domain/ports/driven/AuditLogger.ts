export type AuditEventType =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'password_reset_request'
  | 'password_reset_complete'
  | 'magic_link_sent'
  | 'magic_link_used'
  | 'magic_auth_code_sent'
  | 'magic_auth_code_failed'
  | 'magic_auth_verify_failed'
  | 'sso_login'
  | 'mfa_enabled'
  | 'mfa_disabled'
  | 'mfa_verified'
  | 'mfa_failed'
  | 'device_trusted'
  | 'device_removed'
  | 'account_suspended'
  | 'account_reactivated'
  | 'account_deleted'
  | 'phone_verification_sent'
  | 'phone_verification_success'
  | 'phone_verification_failed'
  | 'verification_level_changed'
  | 'profile_updated'
  | 'role_changed';

export interface AuditEntry {
  readonly uid: string;
  readonly eventType: AuditEventType;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly metadata?: Record<string, unknown>;
}

export interface AuditLogger {
  log(entry: AuditEntry): Promise<void>;
}
