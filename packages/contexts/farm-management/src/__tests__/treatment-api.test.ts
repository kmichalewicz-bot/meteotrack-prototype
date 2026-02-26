import { describe, it, expect, beforeEach } from 'vitest';
import {
  createTreatmentId,
  createTreatmentTypeId,
  createInventoryItemId,
  createFieldId,
} from '@meteotrack/shared-kernel';
import {
  InMemoryTreatmentRepository,
  InMemoryTreatmentTypeRepository,
  InMemoryInventoryRepository,
  InMemoryStockMovementRepository,
  SpyEventPublisher,
} from './mocks';
import {
  TEST_FARM_ID,
  TEST_ACCOUNT_ID,
  TEST_FIELD_ID,
  TEST_TREATMENT_TYPE_ID,
  TEST_USER_ID,
  TEST_INVENTORY_ITEM_ID,
  makeTreatmentType,
  makeTreatment,
} from './fixtures';

import { CreateTreatmentHandler } from '../application/commands/CreateTreatmentHandler';
import { AddProductToTreatmentHandler } from '../application/commands/AddProductToTreatmentHandler';
import { StartTreatmentHandler } from '../application/commands/StartTreatmentHandler';
import { CompleteTreatmentHandler } from '../application/commands/CompleteTreatmentHandler';
import { CancelTreatmentHandler } from '../application/commands/CancelTreatmentHandler';
import { CreateTreatmentTypeHandler } from '../application/commands/CreateTreatmentTypeHandler';
import { GetTreatmentDashboardHandler } from '../application/queries/GetTreatmentDashboardHandler';
import { ListTreatmentTypesHandler } from '../application/queries/ListTreatmentTypesHandler';
import { GetTreatmentsByFieldHandler } from '../application/queries/GetTreatmentsByFieldHandler';
import { TreatmentEventHandler } from '../infrastructure/messaging/TreatmentEventHandler';
import { InventoryItem } from '../domain/entities/InventoryItem';
import type { TreatmentCompleted } from '../domain/events';

// ---------------------------------------------------------------------------
// Shared repos and mocks
// ---------------------------------------------------------------------------

let treatmentRepo: InMemoryTreatmentRepository;
let typeRepo: InMemoryTreatmentTypeRepository;
let inventoryRepo: InMemoryInventoryRepository;
let movementRepo: InMemoryStockMovementRepository;
let eventPublisher: SpyEventPublisher;

beforeEach(() => {
  treatmentRepo = new InMemoryTreatmentRepository();
  typeRepo = new InMemoryTreatmentTypeRepository();
  inventoryRepo = new InMemoryInventoryRepository();
  movementRepo = new InMemoryStockMovementRepository();
  eventPublisher = new SpyEventPublisher();

  // Seed a default treatment type
  typeRepo.seed(makeTreatmentType());
});

// ---------------------------------------------------------------------------
// CreateTreatment
// ---------------------------------------------------------------------------

describe('CreateTreatmentHandler', () => {
  it('should create a draft treatment', async () => {
    const handler = new CreateTreatmentHandler(treatmentRepo, typeRepo, eventPublisher);

    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
      seasonYear: 2026,
      treatmentTypeId: TEST_TREATMENT_TYPE_ID,
      fieldIds: [TEST_FIELD_ID],
      fieldNames: ['Pole Zachodnie'],
      treatedAreaHa: 12.5,
      createdBy: TEST_USER_ID,
      cropName: 'Pszenica ozima',
    });

    expect(result.treatmentId).toBeDefined();

    const saved = await treatmentRepo.findById(result.treatmentId);
    expect(saved).not.toBeNull();
    expect(saved!.status).toBe('draft');
    expect(saved!.farmId).toBe(TEST_FARM_ID);
    expect(saved!.treatmentTypeName).toBe('Oprysk fungicydowy');
    expect(saved!.category).toBe('CROP_PROTECTION');
    expect(saved!.fieldIds).toEqual([TEST_FIELD_ID]);
    expect(saved!.treatedAreaHa).toBe(12.5);
    expect(saved!.cropName).toBe('Pszenica ozima');
  });

  it('should emit TreatmentCreated event', async () => {
    const handler = new CreateTreatmentHandler(treatmentRepo, typeRepo, eventPublisher);

    await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
      seasonYear: 2026,
      treatmentTypeId: TEST_TREATMENT_TYPE_ID,
      fieldIds: [TEST_FIELD_ID],
      fieldNames: ['Pole Zachodnie'],
      treatedAreaHa: 12.5,
      createdBy: TEST_USER_ID,
    });

    expect(eventPublisher.published.length).toBe(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.treatment.created',
    );
  });

  it('should reject unknown treatment type', async () => {
    const handler = new CreateTreatmentHandler(treatmentRepo, typeRepo, eventPublisher);

    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        accountId: TEST_ACCOUNT_ID,
        seasonYear: 2026,
        treatmentTypeId: createTreatmentTypeId('non-existent'),
        fieldIds: [TEST_FIELD_ID],
        fieldNames: ['Pole Zachodnie'],
        treatedAreaHa: 12.5,
        createdBy: TEST_USER_ID,
      }),
    ).rejects.toThrow('TreatmentType');
  });
});

// ---------------------------------------------------------------------------
// AddProductToTreatment
// ---------------------------------------------------------------------------

describe('AddProductToTreatmentHandler', () => {
  it('should add product and recalculate costs', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    // Seed an inventory item
    const invItem = InventoryItem.create({
      id: TEST_INVENTORY_ITEM_ID,
      farmId: TEST_FARM_ID,
      productId: createInventoryItemId('prod-001') as unknown as import('@meteotrack/shared-kernel').ProductId,
      productName: 'Amistar 250 SC',
      category: 'PPP',
      locationId: createInventoryItemId('loc-001') as unknown as import('@meteotrack/shared-kernel').StorageLocationId,
      unit: 'l',
    });
    invItem.addStock(50, 168); // 50L at 168 PLN/L
    inventoryRepo.seed(invItem);

    const handler = new AddProductToTreatmentHandler(
      treatmentRepo,
      inventoryRepo,
      eventPublisher,
    );

    const result = await handler.execute({
      treatmentId: treatment.id,
      inventoryItemId: TEST_INVENTORY_ITEM_ID,
      dosagePerHa: 1.0,
      dosageUnit: 'l',
      registrationNumber: 'R-231/2019',
    });

    expect(result.totalCost).toBeGreaterThan(0);
    expect(result.costPerHa).toBeGreaterThan(0);

    const updated = await treatmentRepo.findById(treatment.id);
    expect(updated!.products.length).toBe(1);
    expect(updated!.products[0].productName).toBe('Amistar 250 SC');
    expect(updated!.products[0].totalQuantity).toBe(12.5); // 1.0 * 12.5 ha
  });

  it('should reject if treatment not editable', async () => {
    const treatment = makeTreatment();
    treatment.start(); // now in_progress
    treatment.complete(); // now completed
    treatment.clearDomainEvents();
    treatmentRepo.seed(treatment);

    const handler = new AddProductToTreatmentHandler(
      treatmentRepo,
      inventoryRepo,
      eventPublisher,
    );

    await expect(
      handler.execute({
        treatmentId: treatment.id,
        inventoryItemId: TEST_INVENTORY_ITEM_ID,
        dosagePerHa: 1.0,
        dosageUnit: 'l',
      }),
    ).rejects.toThrow('not editable');
  });

  it('should reject if inventory item not found', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new AddProductToTreatmentHandler(
      treatmentRepo,
      inventoryRepo,
      eventPublisher,
    );

    await expect(
      handler.execute({
        treatmentId: treatment.id,
        inventoryItemId: createInventoryItemId('non-existent'),
        dosagePerHa: 1.0,
        dosageUnit: 'l',
      }),
    ).rejects.toThrow('InventoryItem');
  });
});

// ---------------------------------------------------------------------------
// StartTreatment
// ---------------------------------------------------------------------------

describe('StartTreatmentHandler', () => {
  it('should transition draft -> in_progress', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new StartTreatmentHandler(treatmentRepo, eventPublisher);
    await handler.execute({ treatmentId: treatment.id });

    const updated = await treatmentRepo.findById(treatment.id);
    expect(updated!.status).toBe('in_progress');
    expect(updated!.startedAt).not.toBeNull();
  });

  it('should emit TreatmentStarted event', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new StartTreatmentHandler(treatmentRepo, eventPublisher);
    await handler.execute({ treatmentId: treatment.id });

    expect(eventPublisher.published.length).toBe(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.treatment.started',
    );
  });

  it('should reject from completed status', async () => {
    const treatment = makeTreatment();
    treatment.start();
    treatment.complete();
    treatment.clearDomainEvents();
    treatmentRepo.seed(treatment);

    const handler = new StartTreatmentHandler(treatmentRepo, eventPublisher);
    await expect(
      handler.execute({ treatmentId: treatment.id }),
    ).rejects.toThrow();
  });
});

// ---------------------------------------------------------------------------
// CompleteTreatment
// ---------------------------------------------------------------------------

describe('CompleteTreatmentHandler', () => {
  it('should mark as completed and emit TreatmentCompleted', async () => {
    const treatment = makeTreatment();
    treatment.start();
    treatment.clearDomainEvents();
    treatmentRepo.seed(treatment);

    const handler = new CompleteTreatmentHandler(treatmentRepo, eventPublisher);
    await handler.execute({ treatmentId: treatment.id });

    const updated = await treatmentRepo.findById(treatment.id);
    expect(updated!.status).toBe('completed');
    expect(updated!.completedAt).not.toBeNull();

    expect(eventPublisher.published.length).toBe(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.treatment.completed',
    );
  });

  it('should reject from draft status', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new CompleteTreatmentHandler(treatmentRepo, eventPublisher);
    await expect(
      handler.execute({ treatmentId: treatment.id }),
    ).rejects.toThrow();
  });
});

// ---------------------------------------------------------------------------
// CancelTreatment
// ---------------------------------------------------------------------------

describe('CancelTreatmentHandler', () => {
  it('should cancel with reason', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new CancelTreatmentHandler(treatmentRepo, eventPublisher);
    await handler.execute({
      treatmentId: treatment.id,
      reason: 'Zmiana planow',
    });

    const updated = await treatmentRepo.findById(treatment.id);
    expect(updated!.status).toBe('cancelled');
    expect(updated!.notes).toBe('Zmiana planow');
  });

  it('should reject from completed status', async () => {
    const treatment = makeTreatment();
    treatment.start();
    treatment.complete();
    treatment.clearDomainEvents();
    treatmentRepo.seed(treatment);

    const handler = new CancelTreatmentHandler(treatmentRepo, eventPublisher);
    await expect(
      handler.execute({ treatmentId: treatment.id }),
    ).rejects.toThrow();
  });

  it('should emit TreatmentCancelled event', async () => {
    const treatment = makeTreatment();
    treatmentRepo.seed(treatment);

    const handler = new CancelTreatmentHandler(treatmentRepo, eventPublisher);
    await handler.execute({ treatmentId: treatment.id });

    expect(eventPublisher.published.length).toBe(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.treatment.cancelled',
    );
  });
});

// ---------------------------------------------------------------------------
// CreateTreatmentType
// ---------------------------------------------------------------------------

describe('CreateTreatmentTypeHandler', () => {
  it('should create custom type for farm', async () => {
    const handler = new CreateTreatmentTypeHandler(typeRepo);

    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      name: 'Podkaszanie miedz',
      category: 'OTHER',
      icon: 'scissors',
      color: '#4CAF50',
      requiresProduct: false,
      requiresDosage: false,
    });

    expect(result.treatmentTypeId).toBeDefined();

    const saved = await typeRepo.findById(result.treatmentTypeId);
    expect(saved).not.toBeNull();
    expect(saved!.name).toBe('Podkaszanie miedz');
    expect(saved!.isCustom).toBe(true);
    expect(saved!.farmId).toBe(TEST_FARM_ID);
  });
});

// ---------------------------------------------------------------------------
// GetTreatmentDashboard
// ---------------------------------------------------------------------------

describe('GetTreatmentDashboardHandler', () => {
  it('should return stats and recent treatments', async () => {
    // Seed treatments
    const t1 = makeTreatment({
      id: createTreatmentId('t-001'),
      seasonYear: 2026,
      category: 'CROP_PROTECTION',
    });
    const t2 = makeTreatment({
      id: createTreatmentId('t-002'),
      seasonYear: 2026,
      category: 'FERTILIZATION',
      treatmentTypeName: 'Nawozenie mineralne',
      treatmentTypeId: createTreatmentTypeId('type-fert'),
    });
    treatmentRepo.seed(t1);
    treatmentRepo.seed(t2);

    const handler = new GetTreatmentDashboardHandler(treatmentRepo);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      seasonYear: 2026,
    });

    expect(result.totalTreatments).toBe(2);
    expect(result.treatments.length).toBe(2);
    expect(result.statusSummaries.length).toBeGreaterThanOrEqual(1);
    expect(result.categorySummaries.length).toBe(2);
  });

  it('should return empty state for new farm', async () => {
    const handler = new GetTreatmentDashboardHandler(treatmentRepo);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      seasonYear: 2026,
    });

    expect(result.totalTreatments).toBe(0);
    expect(result.treatments).toEqual([]);
    expect(result.totalCost).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// ListTreatmentTypes
// ---------------------------------------------------------------------------

describe('ListTreatmentTypesHandler', () => {
  it('should merge system + farm custom types', async () => {
    // Already seeded one system type (farmId = null) in beforeEach
    const customType = makeTreatmentType({
      id: createTreatmentTypeId('custom-001'),
      farmId: TEST_FARM_ID,
      name: 'Podkaszanie',
      category: 'OTHER',
      isCustom: true,
    });
    typeRepo.seed(customType);

    const handler = new ListTreatmentTypesHandler(typeRepo);
    const result = await handler.execute({ farmId: TEST_FARM_ID });

    expect(result.length).toBe(2);
    const names = result.map((t) => t.name);
    expect(names).toContain('Oprysk fungicydowy');
    expect(names).toContain('Podkaszanie');
  });

  it('should filter only active types', async () => {
    const inactiveType = makeTreatmentType({
      id: createTreatmentTypeId('inactive-001'),
      farmId: TEST_FARM_ID,
      name: 'Inactive Type',
    });
    inactiveType.deactivate();
    typeRepo.seed(inactiveType);

    const handler = new ListTreatmentTypesHandler(typeRepo);
    const result = await handler.execute({ farmId: TEST_FARM_ID });

    const names = result.map((t) => t.name);
    expect(names).not.toContain('Inactive Type');
  });
});

// ---------------------------------------------------------------------------
// GetTreatmentsByField
// ---------------------------------------------------------------------------

describe('GetTreatmentsByFieldHandler', () => {
  it('should return field treatment history', async () => {
    const t1 = makeTreatment({ id: createTreatmentId('t-f-001') });
    const t2 = makeTreatment({
      id: createTreatmentId('t-f-002'),
      fieldIds: [createFieldId('other-field')],
      fieldNames: ['Inne Pole'],
    });
    treatmentRepo.seed(t1);
    treatmentRepo.seed(t2);

    const handler = new GetTreatmentsByFieldHandler(treatmentRepo);
    const result = await handler.execute({ fieldId: TEST_FIELD_ID });

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('t-f-001');
  });
});

// ---------------------------------------------------------------------------
// TreatmentEventHandler - Inventory Sync
// ---------------------------------------------------------------------------

describe('TreatmentEventHandler', () => {
  it('should deduct inventory on TreatmentCompleted', async () => {
    // Seed inventory item
    const invItem = InventoryItem.create({
      id: TEST_INVENTORY_ITEM_ID,
      farmId: TEST_FARM_ID,
      productId: createInventoryItemId('prod-001') as unknown as import('@meteotrack/shared-kernel').ProductId,
      productName: 'Amistar 250 SC',
      category: 'PPP',
      locationId: createInventoryItemId('loc-001') as unknown as import('@meteotrack/shared-kernel').StorageLocationId,
      unit: 'l',
    });
    invItem.addStock(50, 168);
    invItem.clearDomainEvents();
    inventoryRepo.seed(invItem);

    const handler = new TreatmentEventHandler(
      inventoryRepo,
      movementRepo,
      eventPublisher,
    );

    const event: TreatmentCompleted = {
      eventType: 'farm-management.treatment.completed',
      aggregateId: 'treatment-001',
      occurredAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      treatmentId: createTreatmentId('treatment-001'),
      farmId: TEST_FARM_ID,
      fieldIds: [TEST_FIELD_ID],
      products: [{
        inventoryItemId: TEST_INVENTORY_ITEM_ID,
        productName: 'Amistar 250 SC',
        category: 'PPP',
        dosageUnit: 'l',
        totalQuantity: 12.5,
        unitCost: 168,
        totalCost: 2100,
      }],
      totalCost: 2100,
    };

    await handler.handleTreatmentCompleted(event);

    // Verify inventory was deducted
    const updatedItem = await inventoryRepo.findById(TEST_INVENTORY_ITEM_ID);
    expect(updatedItem!.currentQuantity).toBe(37.5); // 50 - 12.5

    // Verify stock movement was created
    const movements = movementRepo.getAll();
    expect(movements.length).toBe(1);
    expect(movements[0].direction).toBe('OUT');
    expect(movements[0].sourceType).toBe('ACTIVITY');
    expect(movements[0].quantity).toBe(12.5);
  });

  it('should skip deduction if inventory item not found', async () => {
    const handler = new TreatmentEventHandler(
      inventoryRepo,
      movementRepo,
      eventPublisher,
    );

    const event: TreatmentCompleted = {
      eventType: 'farm-management.treatment.completed',
      aggregateId: 'treatment-002',
      occurredAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      treatmentId: createTreatmentId('treatment-002'),
      farmId: TEST_FARM_ID,
      fieldIds: [TEST_FIELD_ID],
      products: [{
        inventoryItemId: TEST_INVENTORY_ITEM_ID,
        productName: 'Amistar 250 SC',
        category: 'PPP',
        dosageUnit: 'l',
        totalQuantity: 12.5,
        unitCost: 168,
        totalCost: 2100,
      }],
      totalCost: 2100,
    };

    // Should not throw
    await handler.handleTreatmentCompleted(event);
    expect(movementRepo.getAll().length).toBe(0);
  });
});
