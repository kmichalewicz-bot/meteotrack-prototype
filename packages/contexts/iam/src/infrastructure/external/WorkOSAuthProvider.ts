import { WorkOS } from '@workos-inc/node';
import type { AuthProvider, AuthenticatedUser, WorkOSUserInfo, WorkOSInvitationInfo } from '../../domain/ports/driven/AuthProvider';
import type * as admin from 'firebase-admin';

export class WorkOSAuthProvider implements AuthProvider {
  private workos: WorkOS | null = null;

  constructor(
    private readonly workosApiKey: string,
    private readonly firebaseAuth: admin.auth.Auth,
  ) {}

  private getWorkOS(): WorkOS {
    if (!this.workos) {
      this.workos = new WorkOS(this.workosApiKey);
    }
    return this.workos;
  }

  async exchangeCode(code: string, clientId: string): Promise<AuthenticatedUser> {
    const workos = this.getWorkOS();
    const result = await workos.userManagement.authenticateWithCode({
      code,
      clientId,
    });

    const workosUser = result.user;
    return {
      workosUserId: workosUser.id,
      email: workosUser.email,
      firstName: workosUser.firstName ?? undefined,
      lastName: workosUser.lastName ?? undefined,
      profilePictureUrl: workosUser.profilePictureUrl ?? undefined,
    };
  }

  async sendMagicAuthCode(email: string): Promise<void> {
    const workos = this.getWorkOS();
    await workos.userManagement.createMagicAuth({ email });
  }

  async authenticateWithMagicAuth(email: string, code: string, clientId: string): Promise<AuthenticatedUser> {
    const workos = this.getWorkOS();
    const result = await workos.userManagement.authenticateWithMagicAuth({
      email,
      code,
      clientId,
    });

    const workosUser = result.user;
    return {
      workosUserId: workosUser.id,
      email: workosUser.email,
      firstName: workosUser.firstName ?? undefined,
      lastName: workosUser.lastName ?? undefined,
      profilePictureUrl: workosUser.profilePictureUrl ?? undefined,
    };
  }

  async createCustomToken(uid: string, claims: Record<string, unknown>): Promise<string> {
    return this.firebaseAuth.createCustomToken(uid, claims);
  }

  async setCustomClaims(uid: string, claims: Record<string, unknown>): Promise<void> {
    await this.firebaseAuth.setCustomUserClaims(uid, claims);
  }

  async updateEmail(firebaseUid: string, newEmail: string): Promise<void> {
    await this.firebaseAuth.updateUser(firebaseUid, { email: newEmail, emailVerified: true });
  }

  async updatePhoneNumber(firebaseUid: string, newPhone: string): Promise<void> {
    await this.firebaseAuth.updateUser(firebaseUid, { phoneNumber: newPhone });
  }

  /**
   * Ensures a Firebase Auth user exists for the given email.
   * WorkOS UIDs (e.g. 'user_01...') are NOT valid Firebase Auth UIDs,
   * so we look up/create by email and return the Firebase UID.
   */
  async ensureFirebaseUserByEmail(email: string, workosUserId: string): Promise<string> {
    try {
      const userRecord = await this.firebaseAuth.getUserByEmail(email);
      return userRecord.uid;
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err.code === 'auth/user-not-found') {
        const newUser = await this.firebaseAuth.createUser({
          email,
          emailVerified: true,
          displayName: email.split('@')[0],
        });
        return newUser.uid;
      }
      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // WorkOS Sync Methods
  // ---------------------------------------------------------------------------

  async listAllWorkOSUsers(limit: number, cursor?: string): Promise<{ users: WorkOSUserInfo[]; nextCursor?: string }> {
    const workos = this.getWorkOS();
    const result = await workos.userManagement.listUsers({
      limit,
      ...(cursor ? { after: cursor } : {}),
    });

    const users: WorkOSUserInfo[] = result.data.map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName ?? undefined,
      lastName: u.lastName ?? undefined,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));

    return {
      users,
      nextCursor: result.listMetadata?.after ?? undefined,
    };
  }

  async deleteWorkOSUser(workosUserId: string): Promise<void> {
    const workos = this.getWorkOS();
    await workos.userManagement.deleteUser(workosUserId);
  }

  async getWorkOSUserById(workosUserId: string): Promise<WorkOSUserInfo | null> {
    const workos = this.getWorkOS();
    try {
      const u = await workos.userManagement.getUser(workosUserId);
      return {
        id: u.id,
        email: u.email,
        firstName: u.firstName ?? undefined,
        lastName: u.lastName ?? undefined,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      };
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // WorkOS Invitation Methods
  // ---------------------------------------------------------------------------

  async sendInvitation(email: string, expiresInDays = 7, inviterUserId?: string): Promise<WorkOSInvitationInfo> {
    const workos = this.getWorkOS();
    const inv = await workos.userManagement.sendInvitation({
      email,
      expiresInDays,
      ...(inviterUserId ? { inviterUserId } : {}),
    });
    return {
      id: inv.id,
      email: inv.email,
      state: inv.state,
      token: inv.token,
      acceptInvitationUrl: inv.acceptInvitationUrl,
      expiresAt: inv.expiresAt,
    };
  }

  async revokeInvitation(invitationId: string): Promise<void> {
    const workos = this.getWorkOS();
    await workos.userManagement.revokeInvitation(invitationId);
  }
}
