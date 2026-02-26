import type { AccountId, FarmId, PlanId } from '@meteotrack/shared-kernel';
import type { SeasonPlan } from '../../entities/SeasonPlan';

export interface SeasonPlanRepository {
  findById(id: PlanId): Promise<SeasonPlan | null>;
  findByFarmAndSeason(farmId: FarmId, season: string): Promise<SeasonPlan | null>;
  listPendingReview(accountId: AccountId): Promise<SeasonPlan[]>;
  save(plan: SeasonPlan): Promise<void>;
}
