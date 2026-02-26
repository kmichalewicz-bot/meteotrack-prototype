import type { FieldId } from '@meteotrack/shared-kernel';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';

export interface GetTreatmentsByFieldQuery {
  fieldId: FieldId;
}

export interface FieldTreatmentDto {
  id: string;
  treatmentTypeName: string;
  category: string;
  status: string;
  treatedAreaHa: number;
  totalCost: number;
  costPerHa: number;
  products: Array<{
    productName: string;
    dosagePerHa: number;
    dosageUnit: string;
    totalQuantity: number;
  }>;
  cropName: string | null;
  bbchStage: string | null;
  plannedDate: string | null;
  completedAt: { seconds: number; nanoseconds: number } | null;
  createdAt: { seconds: number; nanoseconds: number };
  notes: string | null;
}

export class GetTreatmentsByFieldHandler {
  constructor(
    private readonly treatmentRepo: TreatmentRepository,
  ) {}

  async execute(query: GetTreatmentsByFieldQuery): Promise<FieldTreatmentDto[]> {
    const treatments = await this.treatmentRepo.findByFieldId(query.fieldId);

    return treatments.map((t) => ({
      id: t.id as string,
      treatmentTypeName: t.treatmentTypeName,
      category: t.category,
      status: t.status,
      treatedAreaHa: t.treatedAreaHa,
      totalCost: t.totalCost,
      costPerHa: t.costPerHa,
      products: t.products.map((p) => ({
        productName: p.productName,
        dosagePerHa: p.dosagePerHa,
        dosageUnit: p.dosageUnit,
        totalQuantity: p.totalQuantity,
      })),
      cropName: t.cropName,
      bbchStage: t.bbchStage,
      plannedDate: t.plannedDate,
      completedAt: t.completedAt as { seconds: number; nanoseconds: number } | null,
      createdAt: t.createdAt as { seconds: number; nanoseconds: number },
      notes: t.notes,
    }));
  }
}
