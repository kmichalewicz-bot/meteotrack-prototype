import type {
  TreatmentId,
  InventoryItemId,
} from '@meteotrack/shared-kernel';
import type { TreatmentProduct } from '../../domain/entities/Treatment';
import type { MeasureUnit, ProductCategory } from '../../domain/entities/InventoryItem';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { TreatmentRepository } from '../../domain/ports/driven/TreatmentRepository';
import type { InventoryRepository } from '../../domain/ports/driven/InventoryRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import {
  TreatmentNotFoundError,
  TreatmentNotEditableError,
  InventoryItemNotFoundError,
} from '../../domain/errors';

export interface AddProductToTreatmentCommand {
  treatmentId: TreatmentId;
  inventoryItemId: InventoryItemId;
  dosagePerHa: number;
  dosageUnit: MeasureUnit;
  registrationNumber?: string | null;
}

export interface AddProductToTreatmentResult {
  totalCost: number;
  costPerHa: number;
}

export class AddProductToTreatmentHandler {
  constructor(
    private readonly treatmentRepo: TreatmentRepository,
    private readonly inventoryRepo: InventoryRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(cmd: AddProductToTreatmentCommand): Promise<AddProductToTreatmentResult> {
    const treatment = await this.treatmentRepo.findById(cmd.treatmentId);
    if (!treatment) {
      throw new TreatmentNotFoundError(cmd.treatmentId as string);
    }

    if (!treatment.isEditable) {
      throw new TreatmentNotEditableError(treatment.status);
    }

    // Lookup inventory item for product details & cost
    const inventoryItem = await this.inventoryRepo.findById(cmd.inventoryItemId);
    if (!inventoryItem) {
      throw new InventoryItemNotFoundError(cmd.inventoryItemId as string);
    }

    const totalQuantity = Math.round(cmd.dosagePerHa * treatment.treatedAreaHa * 100) / 100;
    const unitCost = inventoryItem.averageCostPerUnit;
    const totalCost = Math.round(totalQuantity * unitCost * 100) / 100;

    const product: TreatmentProduct = {
      inventoryItemId: cmd.inventoryItemId,
      productName: inventoryItem.productName,
      category: inventoryItem.category as ProductCategory,
      registrationNumber: cmd.registrationNumber ?? null,
      dosagePerHa: cmd.dosagePerHa,
      dosageUnit: cmd.dosageUnit,
      totalQuantity,
      unitCost,
      totalCost,
    };

    treatment.addProduct(product);
    await this.treatmentRepo.save(treatment);

    // Publish domain events
    const events = treatment.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );

    return {
      totalCost: treatment.totalCost,
      costPerHa: treatment.costPerHa,
    };
  }
}
