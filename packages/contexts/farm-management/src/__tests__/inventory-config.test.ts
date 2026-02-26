/**
 * Tests for inventory configuration Cloud Functions.
 *
 * Mocks Firebase infrastructure (Firestore, auth) to test the business logic
 * of fuel tank and storage location CRUD + versioning.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// ---------------------------------------------------------------------------
// In-memory Firestore mock
// ---------------------------------------------------------------------------

type DocData = Record<string, unknown>;

class MockFirestore {
  private store = new Map<string, DocData>();

  doc(path: string) {
    return new MockDocRef(this, path);
  }

  collection(path: string) {
    return new MockCollectionRef(this, path);
  }

  async runTransaction<T>(fn: (tx: MockTransaction) => Promise<T>): Promise<T> {
    const tx = new MockTransaction(this);
    return fn(tx);
  }

  _get(path: string): DocData | undefined {
    return this.store.get(path);
  }

  _set(path: string, data: DocData): void {
    this.store.set(path, { ...data });
  }

  _update(path: string, data: DocData): void {
    const existing = this.store.get(path);
    if (!existing) throw new Error(`Document ${path} not found for update`);
    this.store.set(path, { ...existing, ...data });
  }

  _allInCollection(prefix: string): Array<{ id: string; path: string; data: DocData }> {
    const results: Array<{ id: string; path: string; data: DocData }> = [];
    for (const [path, data] of this.store.entries()) {
      // Match docs that are direct children of the collection (not deeper subcollections)
      if (path.startsWith(prefix + '/')) {
        const rest = path.slice(prefix.length + 1);
        if (!rest.includes('/')) {
          results.push({ id: rest, path, data });
        }
      }
    }
    return results;
  }

  /** Reset store between tests */
  clear() {
    this.store.clear();
  }
}

let docCounter = 0;

class MockDocRef {
  readonly id: string;
  readonly path: string;

  constructor(private db: MockFirestore, path: string) {
    this.path = path;
    const parts = path.split('/');
    this.id = parts[parts.length - 1];
  }

  async get() {
    const data = this.db._get(this.path);
    return {
      exists: !!data,
      data: () => data ? { ...data } : undefined,
      id: this.id,
    };
  }

  async set(data: DocData) {
    this.db._set(this.path, data);
  }

  async update(data: DocData) {
    this.db._update(this.path, data);
  }
}

class MockCollectionRef {
  constructor(private db: MockFirestore, private path: string) {}

  doc(id?: string): MockDocRef {
    const docId = id ?? `auto-${++docCounter}`;
    return new MockDocRef(this.db, `${this.path}/${docId}`);
  }

  where(field: string, op: string, value: unknown): MockQuery {
    return new MockQuery(this.db, this.path, [{ field, op, value }]);
  }

  orderBy(field: string, dir?: string): MockQuery {
    return new MockQuery(this.db, this.path, [], field, dir);
  }

  async get() {
    const docs = this.db._allInCollection(this.path);
    return {
      docs: docs.map((d) => ({
        id: d.id,
        data: () => ({ ...d.data }),
        exists: true,
      })),
      empty: docs.length === 0,
      size: docs.length,
    };
  }
}

class MockQuery {
  private filters: Array<{ field: string; op: string; value: unknown }>;
  private _limit?: number;

  constructor(
    private db: MockFirestore,
    private collectionPath: string,
    filters: Array<{ field: string; op: string; value: unknown }> = [],
    _orderField?: string,
    _orderDir?: string,
  ) {
    this.filters = filters;
  }

  where(field: string, op: string, value: unknown): MockQuery {
    this.filters.push({ field, op, value });
    return this;
  }

  orderBy(): MockQuery {
    return this;
  }

  limit(n: number): MockQuery {
    this._limit = n;
    return this;
  }

  async get() {
    let docs = this.db._allInCollection(this.collectionPath);

    for (const filter of this.filters) {
      docs = docs.filter((d) => {
        const val = d.data[filter.field];
        if (filter.op === '==') return val === filter.value;
        return true;
      });
    }

    if (this._limit) {
      docs = docs.slice(0, this._limit);
    }

    return {
      docs: docs.map((d) => ({
        id: d.id,
        data: () => ({ ...d.data }),
        exists: true,
      })),
      empty: docs.length === 0,
      size: docs.length,
    };
  }
}

class MockTransaction {
  constructor(private db: MockFirestore) {}

  async get(refOrQuery: MockDocRef | MockQuery | MockCollectionRef) {
    return refOrQuery.get();
  }

  set(ref: MockDocRef, data: DocData) {
    this.db._set(ref.path, data);
  }

  update(ref: MockDocRef, data: DocData) {
    this.db._update(ref.path, data);
  }
}

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

const mockDb = new MockFirestore();

const SERVER_TIMESTAMP = { _sentinel: 'serverTimestamp' };

// Mock firebase-functions/v2/https: onCall just returns the handler
vi.mock('firebase-functions/v2/https', () => ({
  onCall: (_opts: unknown, handler: unknown) => handler,
  HttpsError: class HttpsError extends Error {
    constructor(
      public code: string,
      message: string,
      public details?: unknown,
    ) {
      super(message);
      this.name = 'HttpsError';
    }
  },
}));

// Mock firebase-admin/firestore
vi.mock('firebase-admin/firestore', () => ({
  FieldValue: {
    serverTimestamp: () => SERVER_TIMESTAMP,
  },
}));

// Mock helpers
vi.mock('../infrastructure/http/helpers', () => ({
  requireAuth: (req: { auth?: { uid: string } }) => {
    if (!req.auth) throw new Error('Unauthenticated');
    return req.auth.uid;
  },
  resolveAccountId: () => 'test-account',
  getDb: () => mockDb,
  mapDomainError: (err: unknown) => {
    throw err;
  },
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are registered)
// ---------------------------------------------------------------------------

import {
  createFuelTank,
  updateFuelTank,
  archiveFuelTank,
  restoreFuelTank,
  getFuelTankHistory,
  createStorageLocation,
  updateStorageLocation,
  archiveStorageLocation,
  updateInventoryItem,
} from '../infrastructure/http/inventoryConfigFunctions';

// ---------------------------------------------------------------------------
// Helper: build a mock CallableRequest
// ---------------------------------------------------------------------------

function mockRequest(data: unknown, uid = 'user-001') {
  return {
    data,
    auth: { uid, token: { account_id: 'test-account' } },
  };
}

// Because onCall is mocked to return the handler directly,
// the exported consts ARE the handler functions.
type Handler = (req: ReturnType<typeof mockRequest>) => Promise<unknown>;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  mockDb.clear();
  docCounter = 0;
});

// ===========================================================================
// createFuelTank
// ===========================================================================

describe('createFuelTank', () => {
  const handler = createFuelTank as unknown as Handler;

  it('should create a fuel tank with status=active and config_version=1', async () => {
    const result = (await handler(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Zbiornik ON',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    expect(result.tankId).toBeDefined();

    // Verify the tank document
    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${result.tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.name).toBe('Zbiornik ON');
    expect(tankData.fuel_type).toBe('diesel');
    expect(tankData.capacity_liters).toBe(5000);
    expect(tankData.current_level_liters).toBe(5000); // defaults to capacity
    expect(tankData.current_level_pct).toBe(100);
    expect(tankData.status).toBe('active');
    expect(tankData.config_version).toBe(1);
    expect(tankData.low_level_threshold_pct).toBe(20); // default
  });

  it('should create an initial revision (v1, change_type=create)', async () => {
    const result = (await handler(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Test Tank',
        fuel_type: 'adblue',
        capacity_liters: 1000,
        current_level_liters: 500,
        cost_per_liter: 3.20,
      }),
    )) as { tankId: string };

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${result.tankId}/revisions`,
    );
    expect(revisions.length).toBe(1);

    const rev = revisions[0].data;
    expect(rev.version).toBe(1);
    expect(rev.change_type).toBe('create');
    expect(rev.created_by).toBe('user-001');
    expect((rev.snapshot as DocData).name).toBe('Test Tank');
    expect((rev.snapshot as DocData).cost_per_liter).toBe(3.20);
  });

  it('should calculate current_level_pct correctly', async () => {
    const result = (await handler(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Half Tank',
        fuel_type: 'diesel',
        capacity_liters: 1000,
        current_level_liters: 300,
      }),
    )) as { tankId: string };

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${result.tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.current_level_pct).toBe(30);
  });
});

// ===========================================================================
// updateFuelTank
// ===========================================================================

describe('updateFuelTank', () => {
  const create = createFuelTank as unknown as Handler;
  const update = updateFuelTank as unknown as Handler;

  it('should update tank fields and increment config_version', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Original',
        fuel_type: 'diesel',
        capacity_liters: 5000,
        cost_per_liter: 6.50,
      }),
    )) as { tankId: string };

    const result = (await update(
      mockRequest({
        farm_id: 'farm-1',
        tank_id: tankId,
        name: 'Updated Name',
        cost_per_liter: 7.00,
        change_summary: 'Korekta ceny',
      }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.name).toBe('Updated Name');
    expect(tankData.cost_per_liter).toBe(7.00);
    expect(tankData.config_version).toBe(2);
  });

  it('should create a revision with change_type=update', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await update(
      mockRequest({
        farm_id: 'farm-1',
        tank_id: tankId,
        name: 'New Name',
        change_summary: 'Zmiana nazwy',
      }),
    );

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}/revisions`,
    );
    expect(revisions.length).toBe(2); // create + update

    const updateRev = revisions.find((r) => r.data.change_type === 'update')!;
    expect(updateRev.data.version).toBe(2);
    expect(updateRev.data.change_summary).toBe('Zmiana nazwy');
    expect((updateRev.data.snapshot as DocData).name).toBe('New Name');
  });

  it('should recalculate current_level_pct when capacity changes', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 1000,
        current_level_liters: 500,
      }),
    )) as { tankId: string };

    await update(
      mockRequest({
        farm_id: 'farm-1',
        tank_id: tankId,
        capacity_liters: 2000,
      }),
    );

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.current_level_pct).toBe(25); // 500/2000 = 25%
  });

  it('should reject update of archived tank', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    const archive = archiveFuelTank as unknown as Handler;
    await archive(mockRequest({ farm_id: 'farm-1', tank_id: tankId }));

    await expect(
      update(mockRequest({ farm_id: 'farm-1', tank_id: tankId, name: 'Nope' })),
    ).rejects.toThrow('Cannot update an archived fuel tank');
  });

  it('should throw for nonexistent tank', async () => {
    await expect(
      update(mockRequest({ farm_id: 'farm-1', tank_id: 'ghost', name: 'X' })),
    ).rejects.toThrow('not found');
  });
});

// ===========================================================================
// archiveFuelTank
// ===========================================================================

describe('archiveFuelTank', () => {
  const create = createFuelTank as unknown as Handler;
  const archive = archiveFuelTank as unknown as Handler;

  it('should set status to archived and create archive revision', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    const result = (await archive(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId, reason: 'Wycofany' }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.status).toBe('archived');
    expect(tankData.config_version).toBe(2);

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}/revisions`,
    );
    const archiveRev = revisions.find((r) => r.data.change_type === 'archive')!;
    expect(archiveRev).toBeDefined();
    expect(archiveRev.data.change_summary).toBe('Wycofany');
  });

  it('should reject double archive', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await archive(mockRequest({ farm_id: 'farm-1', tank_id: tankId }));

    await expect(
      archive(mockRequest({ farm_id: 'farm-1', tank_id: tankId })),
    ).rejects.toThrow('already archived');
  });
});

// ===========================================================================
// restoreFuelTank
// ===========================================================================

describe('restoreFuelTank', () => {
  const create = createFuelTank as unknown as Handler;
  const update = updateFuelTank as unknown as Handler;
  const archive = archiveFuelTank as unknown as Handler;
  const restore = restoreFuelTank as unknown as Handler;

  it('should unarchive a tank (simple restore)', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await archive(mockRequest({ farm_id: 'farm-1', tank_id: tankId }));
    const result = (await restore(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.status).toBe('active');
    expect(tankData.config_version).toBe(3); // create=1, archive=2, restore=3

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}/revisions`,
    );
    const restoreRev = revisions.find((r) => r.data.change_type === 'restore')!;
    expect(restoreRev).toBeDefined();
    expect(restoreRev.data.version).toBe(3);
  });

  it('should reject unarchive of non-archived tank', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await expect(
      restore(mockRequest({ farm_id: 'farm-1', tank_id: tankId })),
    ).rejects.toThrow('not archived');
  });

  it('should rollback to a specific version (forward-only)', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Original',
        fuel_type: 'diesel',
        capacity_liters: 5000,
        cost_per_liter: 6.50,
      }),
    )) as { tankId: string };

    // Update name to "Changed"
    await update(
      mockRequest({
        farm_id: 'farm-1',
        tank_id: tankId,
        name: 'Changed',
        cost_per_liter: 7.00,
      }),
    );

    // Rollback to version 1 (the original)
    const result = (await restore(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId, target_version: 1 }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;
    const tankData = mockDb._get(tankPath)!;
    expect(tankData.name).toBe('Original');
    expect(tankData.cost_per_liter).toBe(6.50);
    expect(tankData.status).toBe('active');
    expect(tankData.config_version).toBe(3); // Forward-only: creates new version

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}/revisions`,
    );
    const rollbackRev = revisions.find((r) => r.data.change_type === 'rollback')!;
    expect(rollbackRev).toBeDefined();
    expect(rollbackRev.data.version).toBe(3);
    expect(rollbackRev.data.change_summary).toContain('wersji 1');
  });

  it('should throw for nonexistent target version', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await expect(
      restore(
        mockRequest({ farm_id: 'farm-1', tank_id: tankId, target_version: 99 }),
      ),
    ).rejects.toThrow('version 99 not found');
  });
});

// ===========================================================================
// getFuelTankHistory
// ===========================================================================

describe('getFuelTankHistory', () => {
  const create = createFuelTank as unknown as Handler;
  const update = updateFuelTank as unknown as Handler;
  const history = getFuelTankHistory as unknown as Handler;

  it('should return revision history', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    await update(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId, name: 'V2' }),
    );

    const result = (await history(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId }),
    )) as { revisions: DocData[] };

    expect(result.revisions.length).toBe(2);
  });
});

// ===========================================================================
// createStorageLocation
// ===========================================================================

describe('createStorageLocation', () => {
  const create = createStorageLocation as unknown as Handler;

  it('should create a storage location with status=active and revision', async () => {
    const result = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Magazyn A',
        type: 'warehouse',
        capacity_info: '200 m2',
        notes: 'Glowny budynek',
      }),
    )) as { locationId: string };

    expect(result.locationId).toBeDefined();

    const locPath = `accounts/test-account/farms/farm-1/storage_locations/${result.locationId}`;
    const locData = mockDb._get(locPath)!;
    expect(locData.name).toBe('Magazyn A');
    expect(locData.type).toBe('warehouse');
    expect(locData.status).toBe('active');
    expect(locData.config_version).toBe(1);

    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/storage_locations/${result.locationId}/revisions`,
    );
    expect(revisions.length).toBe(1);
    expect(revisions[0].data.change_type).toBe('create');
  });
});

// ===========================================================================
// updateStorageLocation
// ===========================================================================

describe('updateStorageLocation', () => {
  const create = createStorageLocation as unknown as Handler;
  const update = updateStorageLocation as unknown as Handler;

  it('should update location and create revision', async () => {
    const { locationId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Magazyn',
        type: 'warehouse',
      }),
    )) as { locationId: string };

    const result = (await update(
      mockRequest({
        farm_id: 'farm-1',
        location_id: locationId,
        name: 'Magazyn Glowny',
        change_summary: 'Zmiana nazwy',
      }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const locPath = `accounts/test-account/farms/farm-1/storage_locations/${locationId}`;
    const locData = mockDb._get(locPath)!;
    expect(locData.name).toBe('Magazyn Glowny');
    expect(locData.config_version).toBe(2);
  });

  it('should reject update of archived location', async () => {
    const { locationId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Magazyn',
        type: 'warehouse',
      }),
    )) as { locationId: string };

    const archiveLoc = archiveStorageLocation as unknown as Handler;
    await archiveLoc(
      mockRequest({ farm_id: 'farm-1', location_id: locationId }),
    );

    await expect(
      update(
        mockRequest({
          farm_id: 'farm-1',
          location_id: locationId,
          name: 'Nope',
        }),
      ),
    ).rejects.toThrow('Cannot update an archived storage location');
  });
});

// ===========================================================================
// archiveStorageLocation
// ===========================================================================

describe('archiveStorageLocation', () => {
  const create = createStorageLocation as unknown as Handler;
  const archiveLoc = archiveStorageLocation as unknown as Handler;

  it('should archive a storage location', async () => {
    const { locationId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Silos',
        type: 'silo',
      }),
    )) as { locationId: string };

    const result = (await archiveLoc(
      mockRequest({
        farm_id: 'farm-1',
        location_id: locationId,
        reason: 'Rozebrano silos',
      }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const locPath = `accounts/test-account/farms/farm-1/storage_locations/${locationId}`;
    const locData = mockDb._get(locPath)!;
    expect(locData.status).toBe('archived');
    expect(locData.config_version).toBe(2);
  });
});

// ===========================================================================
// updateInventoryItem
// ===========================================================================

describe('updateInventoryItem', () => {
  const updateItem = updateInventoryItem as unknown as Handler;

  it('should update metadata fields', async () => {
    // Seed an item directly
    const itemPath = 'accounts/test-account/farms/farm-1/inventory_items/item-1';
    mockDb._set(itemPath, {
      product_name: 'Original',
      category: 'seeds',
      quantity: 100,
      unit: 'kg',
    });

    const result = (await updateItem(
      mockRequest({
        farm_id: 'farm-1',
        item_id: 'item-1',
        product_name: 'Updated Product',
        low_stock_threshold: 10,
        notes: 'Uwaga: expiry',
      }),
    )) as { success: boolean };

    expect(result.success).toBe(true);

    const itemData = mockDb._get(itemPath)!;
    expect(itemData.product_name).toBe('Updated Product');
    expect(itemData.low_stock_threshold).toBe(10);
    expect(itemData.notes).toBe('Uwaga: expiry');
    // Unchanged fields preserved
    expect(itemData.category).toBe('seeds');
    expect(itemData.quantity).toBe(100);
  });

  it('should throw for nonexistent item', async () => {
    await expect(
      updateItem(
        mockRequest({
          farm_id: 'farm-1',
          item_id: 'ghost',
          product_name: 'Nope',
        }),
      ),
    ).rejects.toThrow('not found');
  });

  it('should allow setting nullable fields to null', async () => {
    const itemPath = 'accounts/test-account/farms/farm-1/inventory_items/item-2';
    mockDb._set(itemPath, {
      product_name: 'Item',
      category: 'other',
      quantity: 5,
      unit: 'szt',
      low_stock_threshold: 10,
      notes: 'Some note',
    });

    await updateItem(
      mockRequest({
        farm_id: 'farm-1',
        item_id: 'item-2',
        low_stock_threshold: null,
        notes: null,
      }),
    );

    const itemData = mockDb._get(itemPath)!;
    expect(itemData.low_stock_threshold).toBeNull();
    expect(itemData.notes).toBeNull();
  });
});

// ===========================================================================
// Version incrementing across multiple operations
// ===========================================================================

describe('version incrementing', () => {
  const create = createFuelTank as unknown as Handler;
  const update = updateFuelTank as unknown as Handler;
  const archive = archiveFuelTank as unknown as Handler;
  const restore = restoreFuelTank as unknown as Handler;

  it('should produce sequential versions: create=1, update=2, archive=3, restore=4', async () => {
    const { tankId } = (await create(
      mockRequest({
        farm_id: 'farm-1',
        name: 'Tank',
        fuel_type: 'diesel',
        capacity_liters: 5000,
      }),
    )) as { tankId: string };

    const tankPath = `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}`;

    // v1 = create
    expect(mockDb._get(tankPath)!.config_version).toBe(1);

    // v2 = update
    await update(
      mockRequest({ farm_id: 'farm-1', tank_id: tankId, name: 'V2' }),
    );
    expect(mockDb._get(tankPath)!.config_version).toBe(2);

    // v3 = archive
    await archive(mockRequest({ farm_id: 'farm-1', tank_id: tankId }));
    expect(mockDb._get(tankPath)!.config_version).toBe(3);

    // v4 = restore
    await restore(mockRequest({ farm_id: 'farm-1', tank_id: tankId }));
    expect(mockDb._get(tankPath)!.config_version).toBe(4);

    // Verify all 4 revisions exist
    const revisions = mockDb._allInCollection(
      `accounts/test-account/farms/farm-1/fuel_tanks/${tankId}/revisions`,
    );
    expect(revisions.length).toBe(4);
    expect(revisions.map((r) => r.data.change_type).sort()).toEqual(
      ['archive', 'create', 'restore', 'update'],
    );
  });
});
