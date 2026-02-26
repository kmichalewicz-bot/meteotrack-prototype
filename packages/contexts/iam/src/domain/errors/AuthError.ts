import { DomainError } from '@meteotrack/shared-kernel';

export class AuthError extends DomainError {
  constructor(message: string, code: string) {
    super(message, code);
    this.name = 'AuthError';
  }
}

export class InvalidEmailError extends AuthError {
  constructor(email: string) {
    super(`Invalid email format: ${email}`, 'INVALID_EMAIL');
    this.name = 'InvalidEmailError';
  }
}

export class InvalidPhoneError extends AuthError {
  constructor(phone: string) {
    super(`Invalid phone number (must be E.164 format): ${phone}`, 'INVALID_PHONE');
    this.name = 'InvalidPhoneError';
  }
}

export class InvalidNipError extends AuthError {
  constructor(nip: string, reason: string) {
    super(`Invalid NIP "${nip}": ${reason}`, 'INVALID_NIP');
    this.name = 'InvalidNipError';
  }
}

export class InvalidUserIdError extends AuthError {
  constructor(id: string) {
    super(`Invalid user ID: "${id}"`, 'INVALID_USER_ID');
    this.name = 'InvalidUserIdError';
  }
}

export class UserNotFoundError extends AuthError {
  constructor(identifier: string) {
    super(`User not found: ${identifier}`, 'USER_NOT_FOUND');
    this.name = 'UserNotFoundError';
  }
}

export class AuthenticationFailedError extends AuthError {
  constructor(reason: string) {
    super(`Authentication failed: ${reason}`, 'AUTHENTICATION_FAILED');
    this.name = 'AuthenticationFailedError';
  }
}

export class SessionNotFoundError extends AuthError {
  constructor(sessionId: string) {
    super(`Session not found: ${sessionId}`, 'SESSION_NOT_FOUND');
    this.name = 'SessionNotFoundError';
  }
}

export class SessionExpiredError extends AuthError {
  constructor(sessionId: string) {
    super(`Session expired: ${sessionId}`, 'SESSION_EXPIRED');
    this.name = 'SessionExpiredError';
  }
}

export class PhoneVerificationError extends AuthError {
  constructor(reason: string) {
    super(`Phone verification failed: ${reason}`, 'PHONE_VERIFICATION_FAILED');
    this.name = 'PhoneVerificationError';
  }
}

export class UnauthorizedAccessError extends AuthError {
  constructor(message = 'Unauthorized access') {
    super(message, 'UNAUTHORIZED');
    this.name = 'UnauthorizedAccessError';
  }
}

export class NipLookupError extends AuthError {
  constructor(nip: string, reason: string) {
    super(`NIP lookup failed for "${nip}": ${reason}`, 'NIP_LOOKUP_FAILED');
    this.name = 'NipLookupError';
  }
}
