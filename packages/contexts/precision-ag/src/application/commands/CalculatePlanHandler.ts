import { createAccountId, createPlanId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { CalculatePlanCommand } from '../../domain/ports/driving';
import { PlanNotFoundError, InvalidSoilSampleError } from '../../domain/errors';
import { calculateFullPlan } from '../../domain/services/PoznanCalculationEngine';
import type { AgronomicSoilCategory, LabMethod } from '../../domain/reference-data/types';

export class CalculatePlanHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(cmd: CalculatePlanCommand): Promise<FertilizationPlanData> {
    const accountId = createAccountId(cmd.accountId);
    const planId = createPlanId(cmd.planId);
    const plan = await this.repo.findById(accountId, planId);

    if (!plan) throw new PlanNotFoundError(cmd.planId);
    if (plan.samples.length === 0) {
      throw new InvalidSoilSampleError('Plan must have at least one soil sample');
    }

    const result = calculateFullPlan({
      crop: plan.crop,
      plannedYield: plan.plannedYield,
      labMethod: plan.labMethod as LabMethod,
      soilCategory: plan.soilCategory as AgronomicSoilCategory,
      yieldCorrections: plan.yieldCorrections,
      mineralFertilizers: plan.mineralFertilizers,
      organicFertilizers: plan.organicFertilizers,
      samples: plan.samples.map(s => ({
        ...s, soilCategory: s.soilCategory as AgronomicSoilCategory,
      })),
    });

    plan.calculations = result.sampleCalculations;
    plan.fieldSummary = result.fieldSummary;
    plan.limingRequirement = result.limingRequirement;
    plan.status = 'calculated';
    plan.updatedAt = new Date().toISOString();

    await this.repo.save(accountId, plan);
    return plan;
  }
}
