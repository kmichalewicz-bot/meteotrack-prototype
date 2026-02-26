// Cloud Functions - HTTP
export { authCallback, authLogout } from './infrastructure/http/authCallbackFunction';

// Cloud Functions - Callable
export { sendAuthCode, verifyAuthCode } from './infrastructure/http/magicAuthFunctions';
export { sendPhoneVerification, confirmPhoneVerification } from './infrastructure/http/phoneVerifyFunctions';
export { nipLookup } from './infrastructure/http/nipLookupFunction';
export { getProfile } from './infrastructure/http/profileFunction';
export { updateUserProfile, requestEmailChange, confirmEmailChange } from './infrastructure/http/settingsFunctions';
export { listUsersForStaff, getClientAccountForStaff } from './infrastructure/http/staffFunctions';
export {
  adminListAllUsers,
  adminGetUserDetail,
  adminSuspendUser,
  adminUpdateUser,
  adminChangeStaffRole,
  adminDeleteUser,
  adminForceAnonymize,
  adminRevokeUserSessions,
  adminGetSyncDashboard,
  adminTriggerSyncScan,
  adminFixSyncOrphan,
  adminGetRetentionDashboard,
  adminBulkPurge,
  adminPurgeUser,
  adminGetAuditLogs,
  adminTriggerRetentionScan,
} from './infrastructure/http/adminFunctions';
export {
  adminReconcileWorkOSSync,
  retentionCleanupScan,
} from './infrastructure/http/adminScheduledFunctions';
export {
  requestAccountDeletion,
  cancelAccountDeletion,
  executeAccountAnonymization,
  purgeAnonymizedAccount,
} from './infrastructure/http/accountDeletionFunctions';

// Domain exports for cross-context usage
export { User } from './domain/entities/User';
export type {
  UserType,
  StaffRole,
  PartnerType,
  VerificationLevel,
  AuthMethod,
  AccountStatus,
  TrustedDevice,
  UserProps,
} from './domain/entities/User';
export { Session } from './domain/entities/Session';
export type { SessionProps } from './domain/entities/Session';

// Value Objects
export { Email } from './domain/value-objects/Email';
export { UserId } from './domain/value-objects/UserId';
export { PhoneNumber } from './domain/value-objects/PhoneNumber';
export { FarmMembership } from './domain/value-objects/FarmMembership';
export type { FarmRole } from './domain/value-objects/FarmMembership';
export { Nip } from './domain/value-objects/Nip';

// Domain Events
export { UserRegistered } from './domain/events/UserRegistered';
export { UserLoggedIn } from './domain/events/UserLoggedIn';
export { PhoneVerified } from './domain/events/PhoneVerified';
export { EmailChangeRequested } from './domain/events/EmailChangeRequested';
export { EmailChanged } from './domain/events/EmailChanged';
export { PhoneChanged } from './domain/events/PhoneChanged';

// Ports (interfaces)
export type { UserRepository } from './domain/ports/driven/UserRepository';
export type { AuthProvider, AuthenticatedUser, WorkOSUserInfo, WorkOSInvitationInfo } from './domain/ports/driven/AuthProvider';
export type { MfaProvider, MfaEnrollment } from './domain/ports/driven/MfaProvider';
export type { AuditLogger, AuditEntry, AuditEventType } from './domain/ports/driven/AuditLogger';
export type { CompanyDataProvider, CompanyData } from './domain/ports/driven/CompanyDataProvider';

// Errors
export {
  AuthError,
  InvalidEmailError,
  InvalidPhoneError,
  InvalidNipError,
  InvalidUserIdError,
  UserNotFoundError,
  AuthenticationFailedError,
  SessionNotFoundError,
  SessionExpiredError,
  PhoneVerificationError,
  UnauthorizedAccessError,
  NipLookupError,
} from './domain/errors/AuthError';
