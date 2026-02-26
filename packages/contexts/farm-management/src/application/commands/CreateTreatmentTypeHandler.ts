import { createTreatmentTypeId } from '@meteotrack/shared-kernel';
import type { TreatmentTypeId, FarmId } from '@meteotrack/shared-kernel';
import { TreatmentType } from '../../domain/entities/TreatmentType';
import type { TreatmentCategory } from '../../domain/entities/Treatment';
import type { TreatmentTypeRepository } from '../../domain/ports/driven/TreatmentTypeRepository';

export interface CreateTreatmentTypeCommand {
  farmId: FarmId;
  name: string;
  category: TreatmentCategory;
  icon: string;
  color: string;
  requiresProduct: boolean;
  requiresDosage: boolean;
  requiresSorCompliance?: boolean;
  sortOrder?: number;
}

export interface CreateTreatmentTypeResult {
  treatmentTypeId: TreatmentTypeId;
}

export class CreateTreatmentTypeHandler {
  constructor(
    private readonly typeRepo: TreatmentTypeRepository,
  ) {}

  async execute(cmd: CreateTreatmentTypeCommand): Promise<CreateTreatmentTypeResult> {
    const treatmentType = TreatmentType.create({
      id: createTreatmentTypeId(crypto.randomUUID()),
      farmId: cmd.farmId,
      name: cmd.name,
      category: cmd.category,
      icon: cmd.icon,
      color: cmd.color,
      requiresProduct: cmd.requiresProduct,
      requiresDosage: cmd.requiresDosage,
      requiresSorCompliance: cmd.requiresSorCompliance,
      sortOrder: cmd.sortOrder,
      isCustom: true,
    });

    await this.typeRepo.save(treatmentType);

    return { treatmentTypeId: treatmentType.id };
  }
}
