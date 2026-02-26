import { AggregateRoot } from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import type { FarmPermission, StaffPermission } from '@meteotrack/shared';
import { hasStaffPermission as checkStaffPerm } from '@meteotrack/shared';
import { Email } from '../value-objects/Email';
import { PhoneNumber } from '../value-objects/PhoneNumber';
import { FarmMembership } from '../value-objects/FarmMembership';
import { UserRegistered } from '../events/UserRegistered';
import { UserLoggedIn } from '../events/UserLoggedIn';
import { PhoneVerified } from '../events/PhoneVerified';
import { EmailChangeRequested } from '../events/EmailChangeRequested';
import { EmailChanged } from '../events/EmailChanged';
import { PhoneChanged } from '../events/PhoneChanged';

export type UserType = 'farmer' | 'advisor' | 'company' | 'partner' | 'staff' | 'family';
export type StaffRole = 'support' | 'sales' | 'ops' | 'lab' | 'field_lead' | 'finance' | 'admin';
export type PartnerType = 'company' | 'individual';
export type VerificationLevel = 'basic' | 'full';
export type AuthMethod = 'magic_link' | 'password' | 'sso';
export type AccountStatus = 'active' | 'suspended' | 'pending_deletion' | 'anonymized' | 'deleted';

export interface TrustedDevice {
  readonly deviceId: string;
  readonly deviceName: string;
  readonly deviceType: 'mobile' | 'desktop' | 'tablet';
  readonly browser?: string;
  readonly os?: string;
  readonly ipAddress: string;
  readonly trustedAt: Timestamp;
  readonly lastUsedAt: Timestamp;
  readonly isCurrent: boolean;
}

export interface UserProps {
  email: Email;
  phone?: PhoneNumber;
  phoneVerified: boolean;
  verificationLevel: VerificationLevel;
  userType: UserType;
  staffRole?: StaffRole;
  partnerType?: PartnerType;
  displayName: string;
  photoUrl?: string;
  authMethod: AuthMethod;
  accountStatus: AccountStatus;
  mfaEnabled: boolean;
  trustedDevices: TrustedDevice[];
  farmMemberships: FarmMembership[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastLoginAt: Timestamp;
}

export class User extends AggregateRoot<string> {
  private _email: Email;
  private _phone?: PhoneNumber;
  private _phoneVerified: boolean;
  private _verificationLevel: VerificationLevel;
  private _userType: UserType;
  private _staffRole?: StaffRole;
  private _partnerType?: PartnerType;
  private _displayName: string;
  private _photoUrl?: string;
  private _authMethod: AuthMethod;
  private _accountStatus: AccountStatus;
  private _mfaEnabled: boolean;
  private _trustedDevices: TrustedDevice[];
  private _farmMemberships: FarmMembership[];
  private _createdAt: Timestamp;
  private _updatedAt: Timestamp;
  private _lastLoginAt: Timestamp;

  private constructor(id: string, props: UserProps) {
    super(id);
    this._email = props.email;
    this._phone = props.phone;
    this._phoneVerified = props.phoneVerified;
    this._verificationLevel = props.verificationLevel;
    this._userType = props.userType;
    this._staffRole = props.staffRole;
    this._partnerType = props.partnerType;
    this._displayName = props.displayName;
    this._photoUrl = props.photoUrl;
    this._authMethod = props.authMethod;
    this._accountStatus = props.accountStatus;
    this._mfaEnabled = props.mfaEnabled;
    this._trustedDevices = [...props.trustedDevices];
    this._farmMemberships = [...props.farmMemberships];
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
    this._lastLoginAt = props.lastLoginAt;
  }

  static register(
    id: string,
    email: Email,
    displayName: string,
    userType: UserType,
    authMethod: AuthMethod,
    now: Timestamp,
    staffRole?: StaffRole,
    partnerType?: PartnerType,
  ): User {
    const user = new User(id, {
      email,
      phoneVerified: false,
      verificationLevel: 'basic',
      userType,
      staffRole,
      partnerType,
      displayName,
      authMethod,
      accountStatus: 'active',
      mfaEnabled: false,
      trustedDevices: [],
      farmMemberships: [],
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    });

    user.addDomainEvent(
      UserRegistered.create(id, email.value, userType, now),
    );

    return user;
  }

  static reconstitute(id: string, props: UserProps): User {
    return new User(id, props);
  }

  recordLogin(now: Timestamp, ipAddress: string, userAgent: string): void {
    this._lastLoginAt = now;
    this._updatedAt = now;
    this.addDomainEvent(
      UserLoggedIn.create(this._id, this._email.value, ipAddress, userAgent, now),
    );
  }

  verifyPhone(phone: PhoneNumber, now: Timestamp): void {
    this._phone = phone;
    this._phoneVerified = true;
    this._verificationLevel = 'full';
    this._updatedAt = now;
    this.addDomainEvent(
      PhoneVerified.create(this._id, phone.value, now),
    );
  }

  updateProfile(displayName: string, photoUrl: string | undefined, now: Timestamp): void {
    this._displayName = displayName;
    this._photoUrl = photoUrl;
    this._updatedAt = now;
  }

  updateUserType(userType: UserType, now: Timestamp): void {
    this._userType = userType;
    this._updatedAt = now;
  }

  setStaffRole(role: StaffRole, now: Timestamp): void {
    this._staffRole = role;
    this._updatedAt = now;
  }

  setPartnerType(partnerType: PartnerType, now: Timestamp): void {
    this._partnerType = partnerType;
    this._updatedAt = now;
  }

  enableMfa(now: Timestamp): void {
    this._mfaEnabled = true;
    this._updatedAt = now;
  }

  disableMfa(now: Timestamp): void {
    this._mfaEnabled = false;
    this._updatedAt = now;
  }

  requestEmailChange(newEmail: Email, now: Timestamp): void {
    this._updatedAt = now;
    this.addDomainEvent(
      EmailChangeRequested.create(this._id, this._email.value, newEmail.value, now),
    );
  }

  confirmEmailChange(newEmail: Email, now: Timestamp): void {
    const previousEmail = this._email.value;
    this._email = newEmail;
    this._updatedAt = now;
    this.addDomainEvent(
      EmailChanged.create(this._id, previousEmail, newEmail.value, now),
    );
  }

  confirmPhoneChange(newPhone: PhoneNumber, now: Timestamp): void {
    const previousPhone = this._phone?.value ?? null;
    this._phone = newPhone;
    this._phoneVerified = true;
    this._updatedAt = now;
    this.addDomainEvent(
      PhoneChanged.create(this._id, previousPhone, newPhone.value, now),
    );
  }

  addFarmMembership(membership: FarmMembership, now: Timestamp): void {
    this._farmMemberships.push(membership);
    this._updatedAt = now;
  }

  suspend(now: Timestamp): void {
    this._accountStatus = 'suspended';
    this._updatedAt = now;
  }

  reactivate(now: Timestamp): void {
    this._accountStatus = 'active';
    this._updatedAt = now;
  }

  get email(): Email { return this._email; }
  get phone(): PhoneNumber | undefined { return this._phone; }
  get phoneVerified(): boolean { return this._phoneVerified; }
  get verificationLevel(): VerificationLevel { return this._verificationLevel; }
  get userType(): UserType { return this._userType; }
  get staffRole(): StaffRole | undefined { return this._staffRole; }
  get partnerType(): PartnerType | undefined { return this._partnerType; }
  get displayName(): string { return this._displayName; }
  get photoUrl(): string | undefined { return this._photoUrl; }
  get authMethod(): AuthMethod { return this._authMethod; }
  get accountStatus(): AccountStatus { return this._accountStatus; }
  get mfaEnabled(): boolean { return this._mfaEnabled; }
  get trustedDevices(): ReadonlyArray<TrustedDevice> { return this._trustedDevices; }
  get farmMemberships(): ReadonlyArray<FarmMembership> { return this._farmMemberships; }
  get createdAt(): Timestamp { return this._createdAt; }
  get updatedAt(): Timestamp { return this._updatedAt; }
  get lastLoginAt(): Timestamp { return this._lastLoginAt; }

  get isActive(): boolean {
    return this._accountStatus === 'active';
  }

  get isStaff(): boolean {
    return this._userType === 'staff';
  }

  get isAdmin(): boolean {
    return this._userType === 'staff' && this._staffRole === 'admin';
  }

  /** Get all farm permissions for a specific farm. Returns empty array if no active membership. */
  getFarmPermissions(farmId: string): readonly FarmPermission[] {
    const membership = this._farmMemberships.find(
      (m) => m.farmId === farmId && m.isActive,
    );
    if (!membership) return [];
    return membership.permissions;
  }

  /** Check if user has a specific farm permission on a specific farm. */
  hasFarmPermission(farmId: string, permission: FarmPermission): boolean {
    const membership = this._farmMemberships.find(
      (m) => m.farmId === farmId && m.isActive,
    );
    if (!membership) return false;
    return membership.hasPermission(permission);
  }

  /** Check if user (staff) has a specific staff permission. */
  hasStaffPermission(permission: StaffPermission): boolean {
    if (!this._staffRole) return false;
    return checkStaffPerm(this._staffRole, permission);
  }
}
