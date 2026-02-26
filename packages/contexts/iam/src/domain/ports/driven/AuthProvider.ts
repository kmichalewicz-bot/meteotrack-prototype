export interface AuthenticatedUser {
  readonly workosUserId: string;
  readonly email: string;
  readonly firstName?: string;
  readonly lastName?: string;
  readonly profilePictureUrl?: string;
}

export interface WorkOSUserInfo {
  readonly id: string;
  readonly email: string;
  readonly firstName?: string;
  readonly lastName?: string;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export interface WorkOSInvitationInfo {
  readonly id: string;
  readonly email: string;
  readonly state: string;
  readonly token: string;
  readonly acceptInvitationUrl: string;
  readonly expiresAt: string;
}

export interface AuthProvider {
  exchangeCode(code: string, clientId: string): Promise<AuthenticatedUser>;
  sendMagicAuthCode(email: string): Promise<void>;
  authenticateWithMagicAuth(email: string, code: string, clientId: string): Promise<AuthenticatedUser>;
  createCustomToken(uid: string, claims: Record<string, unknown>): Promise<string>;
  setCustomClaims(uid: string, claims: Record<string, unknown>): Promise<void>;
  ensureFirebaseUserByEmail(email: string, workosUserId: string): Promise<string>;
  updateEmail(firebaseUid: string, newEmail: string): Promise<void>;
  updatePhoneNumber(firebaseUid: string, newPhone: string): Promise<void>;

  // WorkOS sync methods
  listAllWorkOSUsers(limit: number, cursor?: string): Promise<{ users: WorkOSUserInfo[]; nextCursor?: string }>;
  deleteWorkOSUser(workosUserId: string): Promise<void>;
  getWorkOSUserById(workosUserId: string): Promise<WorkOSUserInfo | null>;

  // WorkOS invitation methods
  sendInvitation(email: string, expiresInDays?: number, inviterUserId?: string): Promise<WorkOSInvitationInfo>;
  revokeInvitation(invitationId: string): Promise<void>;
}
