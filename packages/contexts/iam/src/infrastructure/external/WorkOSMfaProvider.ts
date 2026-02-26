import { WorkOS } from '@workos-inc/node';
import type { MfaProvider, MfaEnrollment } from '../../domain/ports/driven/MfaProvider';

export class WorkOSMfaProvider implements MfaProvider {
  private workos: WorkOS | null = null;

  constructor(
    private readonly workosApiKey: string,
  ) {}

  private getWorkOS(): WorkOS {
    if (!this.workos) {
      this.workos = new WorkOS(this.workosApiKey);
    }
    return this.workos;
  }

  async enrollFactor(phoneNumber: string): Promise<MfaEnrollment> {
    const workos = this.getWorkOS();

    const factor = await workos.mfa.enrollFactor({
      type: 'sms',
      phoneNumber,
    });

    const challenge = await workos.mfa.challengeFactor({
      authenticationFactorId: factor.id,
    });

    return {
      factorId: factor.id,
      challengeId: challenge.id,
    };
  }

  async challengeFactor(factorId: string): Promise<string> {
    const workos = this.getWorkOS();

    const challenge = await workos.mfa.challengeFactor({
      authenticationFactorId: factorId,
    });

    return challenge.id;
  }

  async verifyChallenge(challengeId: string, code: string): Promise<boolean> {
    const workos = this.getWorkOS();

    const response = await workos.mfa.verifyChallenge({
      authenticationChallengeId: challengeId,
      code,
    });

    return response.valid;
  }
}
