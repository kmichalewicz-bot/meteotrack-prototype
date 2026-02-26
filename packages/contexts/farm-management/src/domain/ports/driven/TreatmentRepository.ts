import type { Repository } from '@meteotrack/shared-kernel';
import type { TreatmentId, FarmId, FieldId } from '@meteotrack/shared-kernel';
import type { Treatment, TreatmentStatus, TreatmentCategory } from '../../entities/Treatment';

export interface TreatmentRepository extends Repository<Treatment, TreatmentId> {
  findByFarmId(farmId: FarmId): Promise<Treatment[]>;
  findByFieldId(fieldId: FieldId): Promise<Treatment[]>;
  findByFarmAndStatus(farmId: FarmId, status: TreatmentStatus): Promise<Treatment[]>;
  findByFarmAndSeason(farmId: FarmId, seasonYear: number): Promise<Treatment[]>;
  findByFarmSeasonAndCategory(
    farmId: FarmId,
    seasonYear: number,
    category: TreatmentCategory,
  ): Promise<Treatment[]>;
}
