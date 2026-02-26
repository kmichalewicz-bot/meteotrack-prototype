import { createAccountId, createPlanId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { ApprovePlanCommand } from '../../domain/ports/driving';
import { PlanNotFoundError, PlanNotDraftError } from '../../domain/errors';

export class ApprovePlanHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(cmd: ApprovePlanCommand): Promise<void> {
    const accountId = createAccountId(cmd.accountId);
    const planId = createPlanId(cmd.planId);
    const plan = await this.repo.findById(accountId, planId);

    if (!plan) throw new PlanNotFoundError(cmd.planId);
    if (plan.status !== 'calculated') throw new PlanNotDraftError(cmd.planId);

    plan.status = 'approved';
    plan.updatedAt = new Date().toISOString();

    await this.repo.save(accountId, plan);
  }
}
