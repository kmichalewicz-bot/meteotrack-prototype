import type { FarmId } from '@meteotrack/shared-kernel';
import type { TreatmentTypeRepository } from '../../domain/ports/driven/TreatmentTypeRepository';

export interface ListTreatmentTypesQuery {
  farmId: FarmId;
}

export interface TreatmentTypeDto {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  requiresProduct: boolean;
  requiresDosage: boolean;
  requiresSorCompliance: boolean;
  isActive: boolean;
  sortOrder: number;
  isCustom: boolean;
}

export class ListTreatmentTypesHandler {
  constructor(
    private readonly typeRepo: TreatmentTypeRepository,
  ) {}

  async execute(query: ListTreatmentTypesQuery): Promise<TreatmentTypeDto[]> {
    const types = await this.typeRepo.findActiveByFarm(query.farmId);

    return types
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((t) => ({
        id: t.id as string,
        name: t.name,
        category: t.category,
        icon: t.icon,
        color: t.color,
        requiresProduct: t.requiresProduct,
        requiresDosage: t.requiresDosage,
        requiresSorCompliance: t.requiresSorCompliance,
        isActive: t.isActive,
        sortOrder: t.sortOrder,
        isCustom: t.isCustom,
      }));
  }
}
