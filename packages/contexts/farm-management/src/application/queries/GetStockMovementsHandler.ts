import type { FarmId } from '@meteotrack/shared-kernel';
import type { StockMovementRepository } from '../../domain/ports/driven/StockMovementRepository';

export interface GetStockMovementsQuery {
  farmId: FarmId;
  limit?: number;
  direction?: 'IN' | 'OUT';
  category?: string;
}

export interface StockMovementListItem {
  id: string;
  inventoryItemId: string;
  productName: string;
  category: string;
  type: string;
  direction: string;
  quantity: number;
  unit: string;
  unitCost: number | null;
  totalCost: number | null;
  sourceType: string;
  supplierName: string | null;
  invoiceNumber: string | null;
  fieldId: string | null;
  equipmentId: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
  notes: string | null;
}

export class GetStockMovementsHandler {
  constructor(private readonly movementRepo: StockMovementRepository) {}

  async execute(query: GetStockMovementsQuery): Promise<StockMovementListItem[]> {
    const movements = await this.movementRepo.findByFarmId(query.farmId, {
      limit: query.limit,
      direction: query.direction,
      category: query.category,
    });

    return movements.map((m) => ({
      id: m.id as string,
      inventoryItemId: m.inventoryItemId as string,
      productName: m.productName,
      category: m.category,
      type: m.type,
      direction: m.direction,
      quantity: m.quantity,
      unit: m.unit,
      unitCost: m.unitCost,
      totalCost: m.totalCost,
      sourceType: m.sourceType,
      supplierName: m.supplierName,
      invoiceNumber: m.invoiceNumber,
      fieldId: m.fieldId as string | null,
      equipmentId: m.equipmentId,
      createdAt: m.createdAt as { seconds: number; nanoseconds: number },
      createdBy: m.createdBy,
      notes: m.notes,
    }));
  }
}
