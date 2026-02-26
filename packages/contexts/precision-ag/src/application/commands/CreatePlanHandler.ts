import { createAccountId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { CreatePlanCommand } from '../../domain/ports/driving';
import { getCropById } from '../../domain/reference-data/crop-nutrient-uptake';
import { UnsupportedCropError } from '../../domain/errors';

export class CreatePlanHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(cmd: CreatePlanCommand): Promise<{ planId: string }> {
    const crop = getCropById(cmd.crop);
    if (!crop) throw new UnsupportedCropError(cmd.crop);

    const planId = crypto.randomUUID();
    const now = new Date().toISOString();

    const plan: FertilizationPlanData = {
      id: planId,
      accountId: cmd.accountId,
      farmId: cmd.farmId,
      fieldId: cmd.fieldId,
      season: cmd.season,
      labMethod: cmd.labMethod,
      crop: cmd.crop,
      plannedYield: cmd.plannedYield,
      yieldCorrections: { P: 0, K: 0, Mg: 0 },
      soilCategory: cmd.soilCategory,
      samples: [],
      mineralFertilizers: [],
      organicFertilizers: [],
      calculations: [],
      fieldSummary: null,
      limingRequirement: null,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    await this.repo.save(createAccountId(cmd.accountId), plan);
    return { planId };
  }
}
