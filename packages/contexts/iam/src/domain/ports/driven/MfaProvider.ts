export interface MfaEnrollment {
  readonly factorId: string;
  readonly challengeId: string;
}

export interface MfaProvider {
  enrollFactor(phoneNumber: string): Promise<MfaEnrollment>;
  challengeFactor(factorId: string): Promise<string>;
  verifyChallenge(challengeId: string, code: string): Promise<boolean>;
}
