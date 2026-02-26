import type { Repository } from '@meteotrack/shared-kernel';
import type { TreatmentTypeId, FarmId } from '@meteotrack/shared-kernel';
import type { TreatmentType } from '../../entities/TreatmentType';
import type { TreatmentCategory } from '../../entities/Treatment';

export interface TreatmentTypeRepository extends Repository<TreatmentType, TreatmentTypeId> {
  findSystemDefaults(): Promise<TreatmentType[]>;
  findByFarmId(farmId: FarmId): Promise<TreatmentType[]>;
  findActiveByFarm(farmId: FarmId): Promise<TreatmentType[]>;
  findByCategory(category: TreatmentCategory): Promise<TreatmentType[]>;
}
