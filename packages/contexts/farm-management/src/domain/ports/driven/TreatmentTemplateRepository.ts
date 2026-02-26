import type { Repository } from '@meteotrack/shared-kernel';
import type { TreatmentTemplateId, FarmId, TreatmentTypeId } from '@meteotrack/shared-kernel';
import type { TreatmentTemplate } from '../../entities/TreatmentTemplate';

export interface TreatmentTemplateRepository extends Repository<TreatmentTemplate, TreatmentTemplateId> {
  findByFarmId(farmId: FarmId): Promise<TreatmentTemplate[]>;
  findByFarmAndType(farmId: FarmId, typeId: TreatmentTypeId): Promise<TreatmentTemplate[]>;
}
