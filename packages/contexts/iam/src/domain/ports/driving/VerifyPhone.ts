export interface SendPhoneVerificationCommand {
  readonly uid: string;
  readonly phoneNumber: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export interface SendPhoneVerificationResult {
  readonly challengeId: string;
}

export interface ConfirmPhoneVerificationCommand {
  readonly uid: string;
  readonly firebaseUid: string;
  readonly challengeId: string;
  readonly code: string;
  readonly ipAddress: string;
  readonly userAgent: string;
}

export interface ConfirmPhoneVerificationResult {
  readonly verified: boolean;
}

export interface VerifyPhone {
  send(command: SendPhoneVerificationCommand): Promise<SendPhoneVerificationResult>;
  confirm(command: ConfirmPhoneVerificationCommand): Promise<ConfirmPhoneVerificationResult>;
}
