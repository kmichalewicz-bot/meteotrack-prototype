import { createAccountId, createPlanId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { AddSamplesCommand } from '../../domain/ports/driving';
import { PlanNotFoundError } from '../../domain/errors';

export class AddSamplesToPlanHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(cmd: AddSamplesCommand): Promise<void> {
    const accountId = createAccountId(cmd.accountId);
    const planId = createPlanId(cmd.planId);
    const plan = await this.repo.findById(accountId, planId);
    if (!plan) throw new PlanNotFoundError(cmd.planId);

    plan.samples = cmd.samples;
    plan.status = 'draft';
    plan.calculations = [];
    plan.fieldSummary = null;
    plan.updatedAt = new Date().toISOString();

    await this.repo.save(accountId, plan);
  }
}
