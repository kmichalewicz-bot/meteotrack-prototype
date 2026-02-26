export interface AuthenticateUserCommand {
  readonly code: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export interface AuthenticateUserResult {
  readonly token: string;
  readonly uid: string;
  readonly isNewUser: boolean;
}

export interface AuthenticateUser {
  execute(command: AuthenticateUserCommand): Promise<AuthenticateUserResult>;
}
