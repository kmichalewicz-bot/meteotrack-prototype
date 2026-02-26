import { Entity } from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import type { AuthMethod } from './User';

export interface SessionProps {
  uid: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  authMethod: AuthMethod;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  lastActivityAt: Timestamp;
  isActive: boolean;
}

export class Session extends Entity<string> {
  private _uid: string;
  private _deviceId: string;
  private _ipAddress: string;
  private _userAgent: string;
  private _authMethod: AuthMethod;
  private _createdAt: Timestamp;
  private _expiresAt: Timestamp;
  private _lastActivityAt: Timestamp;
  private _isActive: boolean;

  private constructor(sessionId: string, props: SessionProps) {
    super(sessionId);
    this._uid = props.uid;
    this._deviceId = props.deviceId;
    this._ipAddress = props.ipAddress;
    this._userAgent = props.userAgent;
    this._authMethod = props.authMethod;
    this._createdAt = props.createdAt;
    this._expiresAt = props.expiresAt;
    this._lastActivityAt = props.lastActivityAt;
    this._isActive = props.isActive;
  }

  static create(
    sessionId: string,
    uid: string,
    deviceId: string,
    ipAddress: string,
    userAgent: string,
    authMethod: AuthMethod,
    now: Timestamp,
    expiresAt: Timestamp,
  ): Session {
    return new Session(sessionId, {
      uid,
      deviceId,
      ipAddress,
      userAgent,
      authMethod,
      createdAt: now,
      expiresAt,
      lastActivityAt: now,
      isActive: true,
    });
  }

  static reconstitute(sessionId: string, props: SessionProps): Session {
    return new Session(sessionId, props);
  }

  invalidate(): void {
    this._isActive = false;
  }

  touch(now: Timestamp): void {
    this._lastActivityAt = now;
  }

  isExpired(now: Timestamp): boolean {
    return now.seconds > this._expiresAt.seconds;
  }

  get sessionId(): string { return this._id; }
  get uid(): string { return this._uid; }
  get deviceId(): string { return this._deviceId; }
  get ipAddress(): string { return this._ipAddress; }
  get userAgent(): string { return this._userAgent; }
  get authMethod(): AuthMethod { return this._authMethod; }
  get createdAt(): Timestamp { return this._createdAt; }
  get expiresAt(): Timestamp { return this._expiresAt; }
  get lastActivityAt(): Timestamp { return this._lastActivityAt; }
  get isActive(): boolean { return this._isActive; }
}
