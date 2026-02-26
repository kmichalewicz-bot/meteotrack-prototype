import { describe, it, expect, beforeEach } from 'vitest';
import {
  createFarmId,
  createProductId,
  createStorageLocationId,
  createInventoryItemId,
} from '@meteotrack/shared-kernel';

import { InventoryItem } from '../domain/entities/InventoryItem';
import { StorageLocation } from '../domain/entities/StorageLocation';

import { AddStockHandler } from '../application/commands/AddStockHandler';
import { RemoveStockHandler } from '../application/commands/RemoveStockHandler';
import { LogRefuelingHandler } from '../application/commands/LogRefuelingHandler';
import { PerformStocktakeHandler } from '../application/commands/PerformStocktakeHandler';
import { GetInventoryDashboardHandler } from '../application/queries/GetInventoryDashboardHandler';
import { GetStockMovementsHandler } from '../application/queries/GetStockMovementsHandler';

import {
  InMemoryInventoryRepository,
  InMemoryStockMovementRepository,
  InMemoryStorageLocationRepository,
  InMemoryRefuelingRepository,
  SpyEventPublisher,
} from './mocks';
import { TEST_FARM_ID } from './fixtures';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

let inventoryRepo: InMemoryInventoryRepository;
let movementRepo: InMemoryStockMovementRepository;
let storageLocationRepo: InMemoryStorageLocationRepository;
let refuelingRepo: InMemoryRefuelingRepository;
let eventPublisher: SpyEventPublisher;

const PRODUCT_ID = createProductId('product-001');
const LOCATION_ID = createStorageLocationId('location-001');
const TANK_ID = createStorageLocationId('tank-001');
const USER_ID = 'test-user-001';

beforeEach(() => {
  inventoryRepo = new InMemoryInventoryRepository();
  movementRepo = new InMemoryStockMovementRepository();
  storageLocationRepo = new InMemoryStorageLocationRepository();
  refuelingRepo = new InMemoryRefuelingRepository();
  eventPublisher = new SpyEventPublisher();
});

// ===========================================================================
// AddStock
// ===========================================================================

describe('AddStock', () => {
  it('should create a new inventory item and stock movement', async () => {
    const handler = new AddStockHandler(inventoryRepo, movementRepo, eventPublisher);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Nawóz NPK 15-15-15',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
      quantity: 500,
      unitCost: 3.5,
      createdBy: USER_ID,
    });

    expect(result.inventoryItemId).toBeDefined();
    expect(result.movementId).toBeDefined();

    const item = await inventoryRepo.findById(result.inventoryItemId);
    expect(item).not.toBeNull();
    expect(item!.currentQuantity).toBe(500);
    expect(item!.averageCostPerUnit).toBe(3.5);
    expect(item!.totalValue).toBe(1750);

    const movements = movementRepo.getAll();
    expect(movements).toHaveLength(1);
    expect(movements[0].direction).toBe('IN');
    expect(movements[0].type).toBe('PURCHASE');
    expect(movements[0].quantity).toBe(500);
  });

  it('should add to existing inventory with moving weighted average cost', async () => {
    // Seed an existing item with 100 units @ 4 PLN
    const existing = InventoryItem.create({
      id: createInventoryItemId('existing-001'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Nawóz NPK',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
    });
    existing.addStock(100, 4);
    existing.clearDomainEvents();
    inventoryRepo.seed(existing);

    const handler = new AddStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Nawóz NPK',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
      quantity: 200,
      unitCost: 5,
      createdBy: USER_ID,
    });

    const item = await inventoryRepo.findById(existing.id);
    expect(item!.currentQuantity).toBe(300);
    // Weighted avg: (100*4 + 200*5) / 300 = 1400/300 ≈ 4.67
    expect(item!.averageCostPerUnit).toBeCloseTo(4.67, 1);
  });

  it('should reject zero or negative quantity', async () => {
    const handler = new AddStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        productId: PRODUCT_ID,
        productName: 'Test',
        category: 'FERTILIZER',
        locationId: LOCATION_ID,
        unit: 'kg',
        quantity: 0,
        unitCost: 3,
        createdBy: USER_ID,
      }),
    ).rejects.toThrow('Quantity must be greater than 0');
  });

  it('should emit StockUpdated event', async () => {
    const handler = new AddStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Nawóz',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
      quantity: 100,
      unitCost: 5,
      createdBy: USER_ID,
    });

    expect(eventPublisher.published).toHaveLength(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.inventory.StockUpdated',
    );
  });
});

// ===========================================================================
// RemoveStock
// ===========================================================================

describe('RemoveStock', () => {
  let existingItem: InventoryItem;

  beforeEach(() => {
    existingItem = InventoryItem.create({
      id: createInventoryItemId('inv-remove-001'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Roundup',
      category: 'PPP',
      locationId: LOCATION_ID,
      unit: 'l',
      minimumThreshold: 10,
    });
    existingItem.addStock(50, 25);
    existingItem.clearDomainEvents();
    inventoryRepo.seed(existingItem);
  });

  it('should remove stock and create OUT movement', async () => {
    const handler = new RemoveStockHandler(inventoryRepo, movementRepo, eventPublisher);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      inventoryItemId: existingItem.id,
      quantity: 20,
      createdBy: USER_ID,
    });

    expect(result.newQuantity).toBe(30);

    const movements = movementRepo.getAll();
    expect(movements).toHaveLength(1);
    expect(movements[0].direction).toBe('OUT');
    expect(movements[0].type).toBe('USAGE');
  });

  it('should throw InsufficientStockError when not enough stock', async () => {
    const handler = new RemoveStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        inventoryItemId: existingItem.id,
        quantity: 100,
        createdBy: USER_ID,
      }),
    ).rejects.toThrow('Insufficient stock');
  });

  it('should throw if inventory item not found', async () => {
    const handler = new RemoveStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        inventoryItemId: createInventoryItemId('non-existent'),
        quantity: 10,
        createdBy: USER_ID,
      }),
    ).rejects.toThrow('InventoryItem');
  });

  it('should emit LowStockAlert when below threshold', async () => {
    const handler = new RemoveStockHandler(inventoryRepo, movementRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      inventoryItemId: existingItem.id,
      quantity: 45,
      createdBy: USER_ID,
    });

    const alertEvents = eventPublisher.published.filter(
      (e) => e.eventType === 'farm-management.inventory.LowStockAlert',
    );
    expect(alertEvents).toHaveLength(1);
  });
});

// ===========================================================================
// LogRefueling
// ===========================================================================

describe('LogRefueling', () => {
  beforeEach(() => {
    const tank = StorageLocation.create({
      id: TANK_ID,
      farmId: TEST_FARM_ID,
      name: 'Zbiornik Diesel',
      type: 'TANK',
      capacity: 5000,
      capacityUnit: 'l',
      fuelType: 'DIESEL',
    });
    // Set initial level
    tank.updateLevel(3000, '2026-02-01');
    storageLocationRepo.seed(tank);
  });

  it('should create refueling record and update tank level', async () => {
    const handler = new LogRefuelingHandler(refuelingRepo, storageLocationRepo);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      tankId: TANK_ID,
      equipmentId: 'tractor-001',
      equipmentName: 'John Deere 6120M',
      quantity: 80,
      createdBy: USER_ID,
      costPerLiter: 6.5,
    });

    expect(result.refuelingId).toBeDefined();

    const refuelings = refuelingRepo.getAll();
    expect(refuelings).toHaveLength(1);
    expect(refuelings[0].quantity).toBe(80);
    expect(refuelings[0].totalCost).toBe(520);

    // Tank level should decrease
    const tank = await storageLocationRepo.findById(TANK_ID);
    expect(tank!.currentLevel).toBe(2920);
  });

  it('should throw if tank not found', async () => {
    const handler = new LogRefuelingHandler(refuelingRepo, storageLocationRepo);
    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        tankId: createStorageLocationId('non-existent'),
        equipmentId: 'tractor-001',
        equipmentName: 'Tractor',
        quantity: 50,
        createdBy: USER_ID,
      }),
    ).rejects.toThrow('StorageLocation');
  });

  it('should reject zero or negative quantity', async () => {
    const handler = new LogRefuelingHandler(refuelingRepo, storageLocationRepo);
    await expect(
      handler.execute({
        farmId: TEST_FARM_ID,
        tankId: TANK_ID,
        equipmentId: 'tractor-001',
        equipmentName: 'Tractor',
        quantity: -10,
        createdBy: USER_ID,
      }),
    ).rejects.toThrow('greater than 0');
  });
});

// ===========================================================================
// PerformStocktake
// ===========================================================================

describe('PerformStocktake', () => {
  let item1: InventoryItem;
  let item2: InventoryItem;

  beforeEach(() => {
    item1 = InventoryItem.create({
      id: createInventoryItemId('st-001'),
      farmId: TEST_FARM_ID,
      productId: createProductId('p-001'),
      productName: 'Nawóz A',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
    });
    item1.addStock(100, 5);
    item1.clearDomainEvents();
    inventoryRepo.seed(item1);

    item2 = InventoryItem.create({
      id: createInventoryItemId('st-002'),
      farmId: TEST_FARM_ID,
      productId: createProductId('p-002'),
      productName: 'Nawóz B',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
    });
    item2.addStock(200, 3);
    item2.clearDomainEvents();
    inventoryRepo.seed(item2);
  });

  it('should adjust quantities and create movements', async () => {
    const handler = new PerformStocktakeHandler(inventoryRepo, movementRepo, eventPublisher);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      adjustments: [
        { inventoryItemId: item1.id, newQuantity: 90 },
        { inventoryItemId: item2.id, newQuantity: 210 },
      ],
      createdBy: USER_ID,
    });

    expect(result.adjustmentCount).toBe(2);

    const updatedItem1 = await inventoryRepo.findById(item1.id);
    expect(updatedItem1!.currentQuantity).toBe(90);

    const updatedItem2 = await inventoryRepo.findById(item2.id);
    expect(updatedItem2!.currentQuantity).toBe(210);

    const movements = movementRepo.getAll();
    expect(movements).toHaveLength(2);
    expect(movements.every((m) => m.type === 'ADJUSTMENT')).toBe(true);
  });

  it('should skip items with no change', async () => {
    const handler = new PerformStocktakeHandler(inventoryRepo, movementRepo, eventPublisher);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      adjustments: [
        { inventoryItemId: item1.id, newQuantity: 100 }, // no change
        { inventoryItemId: item2.id, newQuantity: 150 },
      ],
      createdBy: USER_ID,
    });

    expect(result.adjustmentCount).toBe(1);
    expect(movementRepo.getAll()).toHaveLength(1);
  });

  it('should emit StocktakeCompleted event', async () => {
    const handler = new PerformStocktakeHandler(inventoryRepo, movementRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      adjustments: [
        { inventoryItemId: item1.id, newQuantity: 80 },
      ],
      createdBy: USER_ID,
    });

    expect(eventPublisher.published).toHaveLength(1);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.inventory.StocktakeCompleted',
    );
  });
});

// ===========================================================================
// GetInventoryDashboard
// ===========================================================================

describe('GetInventoryDashboard', () => {
  it('should return empty dashboard for farm with no inventory', async () => {
    const handler = new GetInventoryDashboardHandler(
      inventoryRepo,
      movementRepo,
      storageLocationRepo,
    );

    const result = await handler.execute({ farmId: TEST_FARM_ID });

    expect(result.items).toHaveLength(0);
    expect(result.recentMovements).toHaveLength(0);
    expect(result.storageLocations).toHaveLength(0);
    expect(result.categorySummaries).toHaveLength(0);
    expect(result.alerts).toHaveLength(0);
  });

  it('should return items with low stock alerts', async () => {
    const item = InventoryItem.create({
      id: createInventoryItemId('dash-001'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Produkt Testowy',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
      minimumThreshold: 20,
    });
    item.addStock(15, 5);
    item.clearDomainEvents();
    inventoryRepo.seed(item);

    const handler = new GetInventoryDashboardHandler(
      inventoryRepo,
      movementRepo,
      storageLocationRepo,
    );
    const result = await handler.execute({ farmId: TEST_FARM_ID });

    expect(result.items).toHaveLength(1);
    expect(result.alerts).toHaveLength(1);
    expect(result.alerts[0].type).toBe('LOW_STOCK');
    expect(result.categorySummaries).toHaveLength(1);
    expect(result.categorySummaries[0].category).toBe('FERTILIZER');
    expect(result.categorySummaries[0].totalValue).toBe(75);
  });
});

// ===========================================================================
// GetStockMovements
// ===========================================================================

describe('GetStockMovements', () => {
  it('should return empty list when no movements', async () => {
    const handler = new GetStockMovementsHandler(movementRepo);
    const result = await handler.execute({ farmId: TEST_FARM_ID });
    expect(result).toHaveLength(0);
  });
});

// ===========================================================================
// InventoryItem Domain Entity
// ===========================================================================

describe('InventoryItem', () => {
  it('should create with zero quantity', () => {
    const item = InventoryItem.create({
      id: createInventoryItemId('item-001'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Test',
      category: 'SEED',
      locationId: LOCATION_ID,
      unit: 'kg',
    });

    expect(item.currentQuantity).toBe(0);
    expect(item.averageCostPerUnit).toBe(0);
    expect(item.totalValue).toBe(0);
  });

  it('should calculate weighted average cost correctly', () => {
    const item = InventoryItem.create({
      id: createInventoryItemId('item-002'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Test',
      category: 'FERTILIZER',
      locationId: LOCATION_ID,
      unit: 'kg',
    });

    item.addStock(100, 10); // 100 * 10 = 1000
    expect(item.currentQuantity).toBe(100);
    expect(item.averageCostPerUnit).toBe(10);

    item.addStock(100, 20); // 100 * 20 = 2000, total = 3000/200 = 15
    expect(item.currentQuantity).toBe(200);
    expect(item.averageCostPerUnit).toBe(15);
    expect(item.totalValue).toBe(3000);
  });

  it('should reduce stock and maintain average cost', () => {
    const item = InventoryItem.create({
      id: createInventoryItemId('item-003'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Test',
      category: 'PPP',
      locationId: LOCATION_ID,
      unit: 'l',
    });

    item.addStock(100, 10);
    item.removeStock(30);

    expect(item.currentQuantity).toBe(70);
    expect(item.averageCostPerUnit).toBe(10);
    expect(item.totalValue).toBe(700);
  });

  it('should adjust quantity via stocktake', () => {
    const item = InventoryItem.create({
      id: createInventoryItemId('item-004'),
      farmId: TEST_FARM_ID,
      productId: PRODUCT_ID,
      productName: 'Test',
      category: 'FUEL',
      locationId: LOCATION_ID,
      unit: 'l',
    });

    item.addStock(100, 6);
    item.adjustQuantity(85);

    expect(item.currentQuantity).toBe(85);
    expect(item.totalValue).toBe(510);
  });
});
