/**
 * Auth types for Meteotrack platform (spec section 7.3)
 */

import type { FarmPermission } from './permissions';

/** Generic Timestamp type (Firebase-compatible, no Firebase import) */
export type Timestamp = {
  seconds: number;
  nanoseconds: number;
};

// ---------------------------------------------------------------------------
// Union / Literal types
// ---------------------------------------------------------------------------

export type UserType =
  | 'farmer'
  | 'advisor'
  | 'company'
  | 'partner'
  | 'staff'
  | 'family';

export type StaffRole = 'support' | 'sales' | 'ops' | 'lab' | 'field_lead' | 'finance' | 'admin';

export type PartnerType = 'company' | 'individual';

export type VerificationLevel = 'basic' | 'full';

export type AuthMethod = 'magic_link' | 'password' | 'sso';

export type AccountStatus = 'active' | 'suspended' | 'pending_deletion' | 'anonymized' | 'deleted';

export type MfaOperation =
  | 'enable_mfa'
  | 'disable_mfa'
  | 'verify_mfa'
  | 'reset_mfa';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface UserAuth {
  uid: string;
  email: string;
  phone?: string;
  phone_verified: boolean;
  verification_level: VerificationLevel;
  user_type: UserType;
  staff_role?: StaffRole;
  partner_type?: PartnerType;
  display_name: string;
  photo_url?: string;
  auth_method: AuthMethod;
  account_status: AccountStatus;
  mfa_enabled: boolean;
  trusted_devices: TrustedDevice[];
  farm_memberships: FarmMembership[];
  created_at: Timestamp;
  updated_at: Timestamp;
  last_login_at: Timestamp;
  deletion_requested_at?: Timestamp;
  deletion_requested_by?: string;
  anonymized_at?: Timestamp;
  workos_user_id?: string;
  retention_policy?: {
    user_type_at_deletion: UserType;
    min_retention_until: Timestamp;
    legal_basis: string;
    eligible_for_purge: boolean;
  };
  employment_info?: {
    hire_date?: Timestamp;
    termination_date?: Timestamp;
    contract_type: 'employment' | 'b2b';
  };
}

export interface TrustedDevice {
  device_id: string;
  device_name: string;
  device_type: 'mobile' | 'desktop' | 'tablet';
  browser?: string;
  os?: string;
  ip_address: string;
  trusted_at: Timestamp;
  last_used_at: Timestamp;
  is_current: boolean;
}

export interface AuthSession {
  session_id: string;
  uid: string;
  device_id: string;
  ip_address: string;
  user_agent: string;
  auth_method: AuthMethod;
  created_at: Timestamp;
  expires_at: Timestamp;
  last_activity_at: Timestamp;
  is_active: boolean;
}

export interface AuthAuditLog {
  id: string;
  uid: string;
  event_type:
    | 'login_success'
    | 'login_failed'
    | 'logout'
    | 'password_reset_request'
    | 'password_reset_complete'
    | 'magic_link_sent'
    | 'magic_link_used'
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
    | 'role_changed'
    | 'staff_offboarding_initiated'
    | 'staff_role_changed'
    | 'user_suspended_by_admin'
    | 'user_reactivated_by_admin'
    | 'sync_reconciliation_completed'
    | 'sync_orphan_fixed'
    | 'retention_scan_completed'
    | 'bulk_purge_executed';
  ip_address: string;
  user_agent: string;
  device_id?: string;
  metadata?: Record<string, unknown>;
  created_at: Timestamp;
}

export interface AuthContext {
  user: UserAuth | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPhoneVerified: boolean;
  verificationLevel: VerificationLevel;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  verifyPhone: (phoneNumber: string) => Promise<void>;
  confirmPhoneCode: (code: string) => Promise<boolean>;
  refreshSession: () => Promise<void>;
}

export interface FarmMembership {
  farm_id: string;
  farm_name: string;
  account_id?: string;
  role: 'owner' | 'manager' | 'worker' | 'viewer';
  permissions: FarmPermission[];
  joined_at: Timestamp;
  invited_by?: string;
  is_active: boolean;
}

export interface LoginCredentials {
  email: string;
  method: AuthMethod;
  password?: string;
  magic_link_token?: string;
  sso_provider?: string;
  device_info?: {
    device_name: string;
    device_type: 'mobile' | 'desktop' | 'tablet';
    browser?: string;
    os?: string;
  };
}
