import { createAccountId, createPlanId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { GetPlanQuery } from '../../domain/ports/driving';
import { PlanNotFoundError } from '../../domain/errors';

export class GetPlanHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(query: GetPlanQuery): Promise<FertilizationPlanData> {
    const plan = await this.repo.findById(
      createAccountId(query.accountId),
      createPlanId(query.planId),
    );
    if (!plan) throw new PlanNotFoundError(query.planId);
    return plan;
  }
}
