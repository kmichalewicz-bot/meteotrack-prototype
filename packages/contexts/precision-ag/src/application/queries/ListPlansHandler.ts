import { createAccountId } from '@meteotrack/shared-kernel';
import type { FertilizationPlanRepository, FertilizationPlanData } from '../../domain/ports/driven/FertilizationPlanRepository';
import type { ListPlansQuery } from '../../domain/ports/driving';

export class ListPlansHandler {
  constructor(private readonly repo: FertilizationPlanRepository) {}

  async execute(query: ListPlansQuery): Promise<FertilizationPlanData[]> {
    return this.repo.listByAccount(
      createAccountId(query.accountId),
      { season: query.season, fieldId: query.fieldId, farmId: query.farmId },
    );
  }
}
