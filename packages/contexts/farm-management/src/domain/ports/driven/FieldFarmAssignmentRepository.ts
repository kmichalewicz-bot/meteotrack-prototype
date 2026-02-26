import type { FieldId, FarmId } from '@meteotrack/shared-kernel';
import type { FieldFarmAssignment } from '../../entities/FieldFarmAssignment';

export interface FieldFarmAssignmentRepository {
  save(assignment: FieldFarmAssignment): Promise<void>;
  findByFieldId(fieldId: FieldId): Promise<FieldFarmAssignment[]>;
  findByFarmIdAndYear(farmId: FarmId, seasonYear: number): Promise<FieldFarmAssignment[]>;
  findCurrentByFieldId(fieldId: FieldId): Promise<FieldFarmAssignment | null>;
}
