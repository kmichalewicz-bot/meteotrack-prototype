import type { FarmId } from '@meteotrack/shared-kernel';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';

export interface GetTreatmentDashboardQuery {
  farmId: FarmId;
  seasonYear: number;
}

export interface TreatmentListItemDto {
  id: string;
  treatmentTypeName: string;
  category: string;
  status: string;
  fieldNames: string[];
  treatedAreaHa: number;
  totalCost: number;
  costPerHa: number;
  productCount: number;
  cropName: string | null;
  plannedDate: string | null;
  completedAt: { seconds: number; nanoseconds: number } | null;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
}

export interface TreatmentStatusSummary {
  status: string;
  count: number;
}

export interface TreatmentCategorySummary {
  category: string;
  count: number;
  totalCost: number;
}

export interface TreatmentDashboardDto {
  treatments: TreatmentListItemDto[];
  statusSummaries: TreatmentStatusSummary[];
  categorySummaries: TreatmentCategorySummary[];
  totalTreatments: number;
  totalCost: number;
  totalAreaTreated: number;
}

export class GetTreatmentDashboardHandler {
  constructor(
    private readonly treatmentRepo: TreatmentRepository,
  ) {}

  async execute(query: GetTreatmentDashboardQuery): Promise<TreatmentDashboardDto> {
    const treatments = await this.treatmentRepo.findByFarmAndSeason(
      query.farmId,
      query.seasonYear,
    );

    // Map to DTOs
    const treatmentDtos: TreatmentListItemDto[] = treatments.map((t) => ({
      id: t.id as string,
      treatmentTypeName: t.treatmentTypeName,
      category: t.category,
      status: t.status,
      fieldNames: [...t.fieldNames],
      treatedAreaHa: t.treatedAreaHa,
      totalCost: t.totalCost,
      costPerHa: t.costPerHa,
      productCount: t.products.length,
      cropName: t.cropName,
      plannedDate: t.plannedDate,
      completedAt: t.completedAt as { seconds: number; nanoseconds: number } | null,
      createdAt: t.createdAt as { seconds: number; nanoseconds: number },
      createdBy: t.createdBy,
    }));

    // Status summaries
    const statusMap = new Map<string, number>();
    for (const t of treatments) {
      statusMap.set(t.status, (statusMap.get(t.status) ?? 0) + 1);
    }
    const statusSummaries: TreatmentStatusSummary[] = Array.from(
      statusMap.entries(),
    ).map(([status, count]) => ({ status, count }));

    // Category summaries
    const catMap = new Map<string, { count: number; totalCost: number }>();
    for (const t of treatments) {
      const entry = catMap.get(t.category) ?? { count: 0, totalCost: 0 };
      entry.count += 1;
      entry.totalCost += t.totalCost;
      catMap.set(t.category, entry);
    }
    const categorySummaries: TreatmentCategorySummary[] = Array.from(
      catMap.entries(),
    ).map(([category, { count, totalCost }]) => ({
      category,
      count,
      totalCost: Math.round(totalCost * 100) / 100,
    }));

    // Totals
    const totalCost = treatments.reduce((sum, t) => sum + t.totalCost, 0);
    const totalAreaTreated = treatments
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + t.treatedAreaHa, 0);

    return {
      treatments: treatmentDtos,
      statusSummaries,
      categorySummaries,
      totalTreatments: treatments.length,
      totalCost: Math.round(totalCost * 100) / 100,
      totalAreaTreated: Math.round(totalAreaTreated * 100) / 100,
    };
  }
}
