import { createAccountId, createPlanId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { UpdateAssumptionsCommand } from '../../domain/ports/driving';
import { PlanNotFoundError } from '../../domain/errors';

export class UpdateAssumptionsHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(cmd: UpdateAssumptionsCommand): Promise<FertilizationPlanData> {
    const accountId = createAccountId(cmd.accountId);
    const planId = createPlanId(cmd.planId);
    const plan = await this.repo.findById(accountId, planId);

    if (!plan) throw new PlanNotFoundError(cmd.planId);

    if (cmd.plannedYield !== undefined) plan.plannedYield = cmd.plannedYield;
    if (cmd.yieldCorrections !== undefined) plan.yieldCorrections = cmd.yieldCorrections;
    if (cmd.mineralFertilizers !== undefined) plan.mineralFertilizers = cmd.mineralFertilizers;
    if (cmd.organicFertilizers !== undefined) plan.organicFertilizers = cmd.organicFertilizers;

    plan.calculations = [];
    plan.fieldSummary = null;
    plan.limingRequirement = null;
    plan.status = 'draft';
    plan.updatedAt = new Date().toISOString();

    await this.repo.save(accountId, plan);
    return plan;
  }
}
