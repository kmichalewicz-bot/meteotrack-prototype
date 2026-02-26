import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function farmBase(accountId: string, farmId: string) {
  return `accounts/${accountId}/farms/${farmId}`;
}

/** Convert all Firestore Timestamp fields in a doc to ISO strings */
function serializeTimestamps(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val instanceof Timestamp) {
      result[key] = val.toDate().toISOString();
    } else if (val && typeof val === 'object' && '_seconds' in (val as Record<string, unknown>)) {
      const s = (val as Record<string, unknown>)._seconds as number;
      result[key] = new Date(s * 1000).toISOString();
    } else {
      result[key] = val;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// getInventory
// ---------------------------------------------------------------------------

export const getInventory = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.read');

      const base = farmBase(accountId as string, data.farm_id);

      const [itemsSnap, movSnap, locSnap, tankSnap] = await Promise.all([
        db.collection(`${base}/inventory_items`).orderBy('updated_at', 'desc').get(),
        db.collection(`${base}/stock_movements`).orderBy('created_at', 'desc').limit(5).get(),
        db.collection(`${base}/storage_locations`).orderBy('updated_at', 'desc').get(),
        db.collection(`${base}/fuel_tanks`).orderBy('updated_at', 'desc').get(),
      ]);

      const items = itemsSnap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));
      const recentMovements = movSnap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));
      const storageLocations = locSnap.docs
        .map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }))
        .filter((d) => (d as Record<string, unknown>).status !== 'archived');
      const fuelTanks = tankSnap.docs
        .map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }))
        .filter((d) => (d as Record<string, unknown>).status !== 'archived');

      // Category summaries
      const catMap: Record<string, { count: number; totalValue: number; lowStock: number }> = {};
      for (const item of items) {
        const cat = (item as Record<string, unknown>).category as string;
        if (!catMap[cat]) catMap[cat] = { count: 0, totalValue: 0, lowStock: 0 };
        catMap[cat].count += 1;
        catMap[cat].totalValue += ((item as Record<string, unknown>).total_value as number) ?? 0;
        const qty = (item as Record<string, unknown>).quantity as number;
        const threshold = (item as Record<string, unknown>).low_stock_threshold as number | undefined;
        if (threshold != null && qty <= threshold) {
          catMap[cat].lowStock += 1;
        }
      }
      const categoryLabels: Record<string, string> = {
        fuel: 'Paliwo', fertilizer: 'Nawozy', seed: 'Nasiona',
        pesticide: 'Srodki ochrony', spare_parts: 'Czesci zamienne',
        service: 'Uslugi', feed: 'Pasze', other: 'Inne',
      };
      const categorySummaries = Object.entries(catMap).map(([category, v]) => ({
        category,
        label: categoryLabels[category] ?? category,
        item_count: v.count,
        total_value: v.totalValue,
        low_stock_count: v.lowStock,
      }));

      // Alerts
      const sixMonths = Date.now() + 6 * 30 * 24 * 60 * 60 * 1000;
      const alerts: Array<{ id: string; type: string; severity: string; title: string; description: string; item_id?: string }> = [];

      for (const item of items) {
        const rec = item as Record<string, unknown>;
        const qty = rec.quantity as number;
        const threshold = rec.low_stock_threshold as number | undefined;
        if (threshold != null && qty <= threshold) {
          alerts.push({
            id: `low-${rec.id}`,
            type: 'low_stock',
            severity: qty <= 0 ? 'critical' : 'warning',
            title: rec.product_name as string,
            description: `Niski stan: ${qty} ${rec.unit} (prog: ${threshold})`,
            item_id: rec.id as string,
          });
        }
        const expiry = rec.expiry_date as string | undefined;
        if (expiry) {
          const expiryTs = new Date(expiry).getTime();
          if (expiryTs <= sixMonths) {
            alerts.push({
              id: `exp-${rec.id}`,
              type: 'expiring',
              severity: expiryTs <= Date.now() ? 'critical' : 'warning',
              title: rec.product_name as string,
              description: `Wygasa: ${expiry}`,
              item_id: rec.id as string,
            });
          }
        }
      }

      for (const tank of fuelTanks) {
        const rec = tank as Record<string, unknown>;
        const pct = rec.current_level_pct as number;
        const threshold = rec.low_level_threshold_pct as number | undefined;
        if (threshold != null && pct <= threshold) {
          alerts.push({
            id: `fuel-${rec.id}`,
            type: 'fuel_low',
            severity: pct <= 5 ? 'critical' : 'warning',
            title: rec.name as string,
            description: `Niski poziom paliwa: ${pct}%`,
          });
        }
      }

      return { items, recentMovements, storageLocations, categorySummaries, alerts };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// addStock
// ---------------------------------------------------------------------------

export const addStock = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        product_name: string;
        category: string;
        quantity: number;
        unit: string;
        unit_cost: number;
        storage_location_id?: string;
        supplier_name?: string;
        batch_number?: string;
        expiry_date?: string;
        notes?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.create');

      const base = farmBase(accountId as string, data.farm_id);
      const now = FieldValue.serverTimestamp();
      const totalValue = data.quantity * data.unit_cost;

      const itemRef = db.collection(`${base}/inventory_items`).doc();
      const movRef = db.collection(`${base}/stock_movements`).doc();

      const batch = db.batch();

      batch.set(itemRef, {
        product_name: data.product_name,
        category: data.category,
        quantity: data.quantity,
        unit: data.unit,
        unit_cost: data.unit_cost,
        total_value: totalValue,
        storage_location_id: data.storage_location_id ?? null,
        supplier_name: data.supplier_name ?? null,
        batch_number: data.batch_number ?? null,
        expiry_date: data.expiry_date ?? null,
        low_stock_threshold: null,
        notes: data.notes ?? null,
        created_at: now,
        updated_at: now,
      });

      batch.set(movRef, {
        inventory_item_id: itemRef.id,
        product_name: data.product_name,
        category: data.category,
        direction: 'in',
        quantity: data.quantity,
        unit: data.unit,
        unit_cost: data.unit_cost,
        total_cost: totalValue,
        source_type: 'purchase',
        supplier_name: data.supplier_name ?? null,
        notes: data.notes ?? null,
        created_at: now,
      });

      await batch.commit();

      return { inventoryItemId: itemRef.id, movementId: movRef.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// removeStock
// ---------------------------------------------------------------------------

export const removeStock = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        inventory_item_id: string;
        quantity: number;
        reason_type?: string;
        field_id?: string;
        notes?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.update');

      const base = farmBase(accountId as string, data.farm_id);
      const itemRef = db.doc(`${base}/inventory_items/${data.inventory_item_id}`);
      const itemSnap = await itemRef.get();

      if (!itemSnap.exists) {
        throw new Error(`Inventory item ${data.inventory_item_id} not found`);
      }

      const itemData = itemSnap.data()!;
      const newQty = (itemData.quantity as number) - data.quantity;
      const newTotal = newQty * (itemData.unit_cost as number);
      const now = FieldValue.serverTimestamp();

      const movRef = db.collection(`${base}/stock_movements`).doc();
      const batch = db.batch();

      batch.update(itemRef, {
        quantity: newQty,
        total_value: newTotal,
        updated_at: now,
      });

      batch.set(movRef, {
        inventory_item_id: data.inventory_item_id,
        product_name: itemData.product_name,
        category: itemData.category,
        direction: 'out',
        quantity: data.quantity,
        unit: itemData.unit,
        unit_cost: itemData.unit_cost,
        total_cost: data.quantity * (itemData.unit_cost as number),
        source_type: data.reason_type ?? 'usage',
        field_id: data.field_id ?? null,
        notes: data.notes ?? null,
        created_at: now,
      });

      await batch.commit();

      return { movementId: movRef.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getStockMovements
// ---------------------------------------------------------------------------

export const getStockMovements = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        limit?: number;
        direction?: 'in' | 'out';
        category?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.read');

      const base = farmBase(accountId as string, data.farm_id);
      let query = db
        .collection(`${base}/stock_movements`)
        .orderBy('created_at', 'desc') as FirebaseFirestore.Query;

      if (data.direction) {
        query = query.where('direction', '==', data.direction);
      }
      if (data.category) {
        query = query.where('category', '==', data.category);
      }
      query = query.limit(data.limit ?? 50);

      const snap = await query.get();
      const movements = snap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));

      return { movements };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getStorageLocations
// ---------------------------------------------------------------------------

export const getStorageLocations = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.read');

      const base = farmBase(accountId as string, data.farm_id);

      const [locSnap, tankSnap] = await Promise.all([
        db.collection(`${base}/storage_locations`).orderBy('updated_at', 'desc').get(),
        db.collection(`${base}/fuel_tanks`).orderBy('updated_at', 'desc').get(),
      ]);

      const storageLocations = locSnap.docs
        .map((d) => ({
          id: d.id,
          ...serializeTimestamps(d.data()),
          type_group: 'storage',
        }))
        .filter((d) => (d as Record<string, unknown>).status !== 'archived');

      const fuelTanks = tankSnap.docs
        .map((d) => ({
          id: d.id,
          ...serializeTimestamps(d.data()),
          type_group: 'fuel_tank',
        }))
        .filter((d) => (d as Record<string, unknown>).status !== 'archived');

      return { locations: [...storageLocations, ...fuelTanks] };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getRefuelings
// ---------------------------------------------------------------------------

export const getRefuelings = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        limit?: number;
        tank_id?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.read');

      const base = farmBase(accountId as string, data.farm_id);
      let query = db
        .collection(`${base}/refuelings`)
        .orderBy('created_at', 'desc') as FirebaseFirestore.Query;

      if (data.tank_id) {
        query = query.where('tank_id', '==', data.tank_id);
      }
      query = query.limit(data.limit ?? 50);

      const snap = await query.get();
      const refuelings = snap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));

      return { refuelings };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// logRefueling
// ---------------------------------------------------------------------------

export const logRefueling = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        tank_id: string;
        equipment_name?: string;
        quantity_liters: number;
        meter_reading?: number;
        meter_unit?: string;
        notes?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.update');

      const base = farmBase(accountId as string, data.farm_id);
      const now = FieldValue.serverTimestamp();

      const tankRef = db.doc(`${base}/fuel_tanks/${data.tank_id}`);
      const tankSnap = await tankRef.get();

      if (!tankSnap.exists) {
        throw new Error(`Fuel tank ${data.tank_id} not found`);
      }

      const tankData = tankSnap.data()!;
      const newLevel = (tankData.current_level_liters as number) - data.quantity_liters;
      const capacity = tankData.capacity_liters as number;
      const newPct = Math.round((newLevel / capacity) * 100);

      const refRef = db.collection(`${base}/refuelings`).doc();
      const movRef = db.collection(`${base}/stock_movements`).doc();

      const fuelType = tankData.fuel_type as string;
      const costPerLiter = (tankData.cost_per_liter as number) ?? 0;

      const batch = db.batch();

      batch.set(refRef, {
        tank_id: data.tank_id,
        tank_name: tankData.name,
        fuel_type: fuelType,
        equipment_name: data.equipment_name ?? null,
        quantity_liters: data.quantity_liters,
        meter_reading: data.meter_reading ?? null,
        meter_unit: data.meter_unit ?? null,
        total_cost: data.quantity_liters * costPerLiter,
        notes: data.notes ?? null,
        created_at: now,
      });

      batch.set(movRef, {
        inventory_item_id: data.tank_id,
        product_name: `${fuelType} (tankowanie)`,
        category: 'fuel',
        direction: 'out',
        quantity: data.quantity_liters,
        unit: 'l',
        unit_cost: costPerLiter,
        total_cost: data.quantity_liters * costPerLiter,
        source_type: 'refueling',
        equipment_name: data.equipment_name ?? null,
        notes: data.notes ?? null,
        created_at: now,
      });

      batch.update(tankRef, {
        current_level_liters: newLevel,
        current_level_pct: newPct,
        last_reading_date: new Date().toISOString(),
        updated_at: now,
      });

      await batch.commit();

      return { refuelingId: refRef.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// seedInventoryData
// ---------------------------------------------------------------------------

export const seedInventoryData = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id?: string };
      const farmId = data.farm_id ?? 'default';

      requireFarmPermission(request, farmId, 'farm.inventory.create');

      const base = farmBase(accountId as string, farmId);
      const now = FieldValue.serverTimestamp();

      const batch = db.batch();

      // ---- Storage locations ------------------------------------------------
      const locations: Array<{ id: string; [k: string]: unknown }> = [
        { id: 'loc-1', name: 'Magazyn glowny', type: 'warehouse', capacity_info: '200 m2', notes: 'Glowny budynek magazynowy' },
        { id: 'loc-2', name: 'Silos A', type: 'silo', capacity_info: '50 t', notes: 'Silos na zboze' },
        { id: 'loc-3', name: 'Silos B', type: 'silo', capacity_info: '50 t', notes: 'Silos na rzepak' },
        { id: 'loc-4', name: 'Zbiornik ON', type: 'tank', capacity_info: '5000 l', notes: 'Zbiornik paliwa diesel' },
        { id: 'loc-5', name: 'Wiata maszynowa', type: 'shed', capacity_info: '150 m2', notes: 'Czesci zamienne i smary' },
        { id: 'loc-6', name: 'Skladowisko polowe', type: 'field_storage', capacity_info: '500 m2', notes: 'Nawozy i srodki ochrony' },
      ];
      for (const loc of locations) {
        const { id, ...rest } = loc;
        const ref = db.doc(`${base}/storage_locations/${id}`);
        batch.set(ref, { ...rest, status: 'active', config_version: 1, created_at: now, updated_at: now });
      }

      // ---- Inventory items --------------------------------------------------
      const items: Array<{ id: string; [k: string]: unknown }> = [
        // Seeds
        { id: 'inv-1', product_name: 'Pszenica ozima Artist', category: 'seeds', quantity: 2400, unit: 'kg', unit_cost: 1.85, total_value: 4440, storage_location_id: 'loc-2', supplier_name: 'Hodowla Roslin Strzelce', batch_number: 'ART-2025-001', expiry_date: '2026-09-30', low_stock_threshold: 500 },
        { id: 'inv-2', product_name: 'Rzepak DK Exstorm', category: 'seeds', quantity: 150, unit: 'kg', unit_cost: 48.50, total_value: 7275, storage_location_id: 'loc-2', supplier_name: 'Dekalb / Bayer', batch_number: 'DKE-2025-044', expiry_date: '2026-08-15', low_stock_threshold: 30 },
        // Fertilizers
        { id: 'inv-3', product_name: 'Polifoska 6-20-30', category: 'fertilizers', quantity: 5000, unit: 'kg', unit_cost: 2.95, total_value: 14750, storage_location_id: 'loc-6', supplier_name: 'Grupa Azoty', batch_number: 'PF-2025-112', expiry_date: null, low_stock_threshold: 1000 },
        { id: 'inv-4', product_name: 'Saletra amonowa 34%', category: 'fertilizers', quantity: 3000, unit: 'kg', unit_cost: 2.10, total_value: 6300, storage_location_id: 'loc-6', supplier_name: 'Grupa Azoty', batch_number: 'SA-2025-089', expiry_date: null, low_stock_threshold: 500 },
        { id: 'inv-5', product_name: 'Mocznik 46%', category: 'fertilizers', quantity: 800, unit: 'kg', unit_cost: 2.40, total_value: 1920, storage_location_id: 'loc-6', supplier_name: 'Grupa Azoty', batch_number: 'MO-2025-055', expiry_date: null, low_stock_threshold: 500 },
        // Pesticides
        { id: 'inv-6', product_name: 'Atlantis Star 12 OD', category: 'pesticides', quantity: 15, unit: 'l', unit_cost: 320.00, total_value: 4800, storage_location_id: 'loc-1', supplier_name: 'Bayer CropScience', batch_number: 'ATL-2025-007', expiry_date: '2027-03-31', low_stock_threshold: 5 },
        { id: 'inv-7', product_name: 'Roundup PowerFlex', category: 'pesticides', quantity: 40, unit: 'l', unit_cost: 85.00, total_value: 3400, storage_location_id: 'loc-1', supplier_name: 'Bayer CropScience', batch_number: 'RPF-2025-021', expiry_date: '2027-06-30', low_stock_threshold: 10 },
        { id: 'inv-8', product_name: 'Prosaro 250 EC', category: 'pesticides', quantity: 8, unit: 'l', unit_cost: 290.00, total_value: 2320, storage_location_id: 'loc-1', supplier_name: 'Bayer CropScience', batch_number: 'PRO-2025-015', expiry_date: '2027-01-15', low_stock_threshold: 3 },
        // Fuel
        { id: 'inv-9', product_name: 'Olej napedowy (ON)', category: 'fuel', quantity: 4200, unit: 'l', unit_cost: 6.85, total_value: 28770, storage_location_id: 'loc-4', supplier_name: 'Orlen', batch_number: null, expiry_date: null, low_stock_threshold: 1000 },
        { id: 'inv-10', product_name: 'AdBlue', category: 'fuel', quantity: 800, unit: 'l', unit_cost: 3.20, total_value: 2560, storage_location_id: 'loc-4', supplier_name: 'Orlen', batch_number: null, expiry_date: null, low_stock_threshold: 200 },
        // Spare parts
        { id: 'inv-11', product_name: 'Filtr oleju silnikowego', category: 'spare_parts', quantity: 6, unit: 'szt', unit_cost: 45.00, total_value: 270, storage_location_id: 'loc-5', supplier_name: 'Agro-Masz', batch_number: null, expiry_date: null, low_stock_threshold: 2 },
        { id: 'inv-12', product_name: 'Filtr powietrza kombajn', category: 'spare_parts', quantity: 3, unit: 'szt', unit_cost: 185.00, total_value: 555, storage_location_id: 'loc-5', supplier_name: 'Claas Polska', batch_number: null, expiry_date: null, low_stock_threshold: 1 },
        { id: 'inv-13', product_name: 'Pasek klinowy B-2240', category: 'spare_parts', quantity: 4, unit: 'szt', unit_cost: 32.00, total_value: 128, storage_location_id: 'loc-5', supplier_name: 'SKF', batch_number: null, expiry_date: null, low_stock_threshold: 2 },
        // Other
        { id: 'inv-14', product_name: 'Olej hydrauliczny HL-46', category: 'other', quantity: 60, unit: 'l', unit_cost: 18.50, total_value: 1110, storage_location_id: 'loc-5', supplier_name: 'Orlen Oil', batch_number: null, expiry_date: null, low_stock_threshold: 20 },
        { id: 'inv-15', product_name: 'Smar uniwersalny EP-2', category: 'other', quantity: 10, unit: 'kg', unit_cost: 22.00, total_value: 220, storage_location_id: 'loc-5', supplier_name: 'Orlen Oil', batch_number: null, expiry_date: null, low_stock_threshold: 3 },
        { id: 'inv-16', product_name: 'Sznurek do prasy HR', category: 'other', quantity: 12, unit: 'szt', unit_cost: 145.00, total_value: 1740, storage_location_id: 'loc-5', supplier_name: 'Agro-Masz', batch_number: null, expiry_date: null, low_stock_threshold: 4 },
      ];
      for (const item of items) {
        const { id, ...rest } = item;
        const ref = db.doc(`${base}/inventory_items/${id}`);
        batch.set(ref, { ...rest, created_at: now, updated_at: now });
      }

      // ---- Stock movements --------------------------------------------------
      const movements: Array<{ id: string; [k: string]: unknown }> = [
        { id: 'mov-1', inventory_item_id: 'inv-3', product_name: 'Polifoska 6-20-30', category: 'fertilizers', direction: 'in', quantity: 5000, unit: 'kg', unit_cost: 2.95, total_cost: 14750, source_type: 'purchase', supplier_name: 'Grupa Azoty', notes: 'Dostawa na sezon wiosenny' },
        { id: 'mov-2', inventory_item_id: 'inv-9', product_name: 'Olej napedowy (ON)', category: 'fuel', direction: 'in', quantity: 5000, unit: 'l', unit_cost: 6.85, total_cost: 34250, source_type: 'purchase', supplier_name: 'Orlen', notes: 'Tankowanie zbiornika glownego' },
        { id: 'mov-3', inventory_item_id: 'inv-1', product_name: 'Pszenica ozima Artist', category: 'seeds', direction: 'out', quantity: 600, unit: 'kg', unit_cost: 1.85, total_cost: 1110, source_type: 'usage', field_id: 'field-1', notes: 'Siew na polu polnocnym' },
        { id: 'mov-4', inventory_item_id: 'inv-4', product_name: 'Saletra amonowa 34%', category: 'fertilizers', direction: 'out', quantity: 2000, unit: 'kg', unit_cost: 2.10, total_cost: 4200, source_type: 'usage', field_id: 'field-2', notes: 'Nawozenie wiosenne pszenicy' },
        { id: 'mov-5', inventory_item_id: 'inv-6', product_name: 'Atlantis Star 12 OD', category: 'pesticides', direction: 'out', quantity: 5, unit: 'l', unit_cost: 320.00, total_cost: 1600, source_type: 'usage', field_id: 'field-1', notes: 'Oprysk herbicydowy' },
        { id: 'mov-6', inventory_item_id: 'inv-9', product_name: 'Olej napedowy (ON)', category: 'fuel', direction: 'out', quantity: 800, unit: 'l', unit_cost: 6.85, total_cost: 5480, source_type: 'refueling', notes: 'Tankowania marzec 2025' },
        { id: 'mov-7', inventory_item_id: 'inv-11', product_name: 'Filtr oleju silnikowego', category: 'spare_parts', direction: 'out', quantity: 2, unit: 'szt', unit_cost: 45.00, total_cost: 90, source_type: 'usage', notes: 'Wymiana filtra - ciagnik JD' },
        { id: 'mov-8', inventory_item_id: 'inv-10', product_name: 'AdBlue', category: 'fuel', direction: 'in', quantity: 1000, unit: 'l', unit_cost: 3.20, total_cost: 3200, source_type: 'purchase', supplier_name: 'Orlen', notes: 'Uzupelnienie zapasu AdBlue' },
      ];
      for (const mov of movements) {
        const { id, ...rest } = mov;
        const ref = db.doc(`${base}/stock_movements/${id}`);
        batch.set(ref, { ...rest, created_at: now });
      }

      // ---- Fuel tanks -------------------------------------------------------
      const tanks: Array<{ id: string; [k: string]: unknown }> = [
        { id: 'tank-1', name: 'Zbiornik ON glowny', fuel_type: 'diesel', capacity_liters: 5000, current_level_liters: 4200, current_level_pct: 84, low_level_threshold_pct: 20, cost_per_liter: 6.85, last_reading_date: '2025-10-14' },
        { id: 'tank-2', name: 'Zbiornik AdBlue', fuel_type: 'adblue', capacity_liters: 1000, current_level_liters: 800, current_level_pct: 80, low_level_threshold_pct: 25, cost_per_liter: 3.20, last_reading_date: '2025-10-12' },
        { id: 'tank-3', name: 'Zbiornik benzyna', fuel_type: 'gasoline', capacity_liters: 500, current_level_liters: 180, current_level_pct: 36, low_level_threshold_pct: 20, cost_per_liter: 6.50, last_reading_date: '2025-10-10' },
      ];
      for (const tank of tanks) {
        const { id, ...rest } = tank;
        const ref = db.doc(`${base}/fuel_tanks/${id}`);
        batch.set(ref, { ...rest, status: 'active', config_version: 1, created_at: now, updated_at: now });
      }

      // ---- Refuelings -------------------------------------------------------
      const refuelings: Array<{ id: string; [k: string]: unknown }> = [
        { id: 'ref-1', tank_id: 'tank-1', tank_name: 'Zbiornik ON glowny', fuel_type: 'diesel', equipment_name: 'John Deere 6130R', quantity_liters: 120, meter_reading: 4850, meter_unit: 'mth', notes: null },
        { id: 'ref-2', tank_id: 'tank-1', tank_name: 'Zbiornik ON glowny', fuel_type: 'diesel', equipment_name: 'Claas Lexion 670', quantity_liters: 250, meter_reading: 1230, meter_unit: 'mth', notes: 'Przed zniw' },
        { id: 'ref-3', tank_id: 'tank-2', tank_name: 'Zbiornik AdBlue', fuel_type: 'adblue', equipment_name: 'John Deere 6130R', quantity_liters: 30, meter_reading: 4850, meter_unit: 'mth', notes: null },
        { id: 'ref-4', tank_id: 'tank-1', tank_name: 'Zbiornik ON glowny', fuel_type: 'diesel', equipment_name: 'New Holland T7.210', quantity_liters: 180, meter_reading: 3200, meter_unit: 'mth', notes: 'Orka jesienna' },
        { id: 'ref-5', tank_id: 'tank-3', tank_name: 'Zbiornik benzyna', fuel_type: 'gasoline', equipment_name: 'Piła Stihl MS 261', quantity_liters: 5, meter_reading: null, meter_unit: null, notes: 'Przycinka drewna' },
      ];
      for (const ref of refuelings) {
        const { id, ...rest } = ref;
        const docRef = db.doc(`${base}/refuelings/${id}`);
        batch.set(docRef, { ...rest, created_at: now });
      }

      // ---- Invoices -------------------------------------------------------
      const invoices: Array<{ id: string; [k: string]: unknown }> = [
        {
          id: 'imp-1', invoice_number: 'FV/2025/0341', supplier_name: 'Grupa Azoty S.A.', supplier_nip: '8133070377', invoice_date: '2025-10-01', total_gross: 12160, source: 'ksef', status: 'approved',
          items: [
            { product_name: 'Polifoska 6-20-30 (3200 kg)', matched_product_name: 'Polifoska 6-20-30', match_confidence: 0.98, quantity: 3200, unit: 'kg', unit_price: 3.1, total_gross: 9920, status: 'matched', category: 'fertilizer' },
            { product_name: 'Transport', quantity: 1, unit: 'usl', unit_price: 2240, total_gross: 2240, status: 'manual', category: 'other' },
          ],
        },
        {
          id: 'imp-2', invoice_number: 'FV/2025/0355', supplier_name: 'Bayer CropScience', supplier_nip: '5272579440', invoice_date: '2025-10-05', total_gross: 7380, source: 'ksef', status: 'pending_review',
          items: [
            { product_name: 'Atlantis Star 12 OD 15l', matched_product_name: 'Atlantis Star 12 OD', match_confidence: 0.95, quantity: 15, unit: 'l', unit_price: 380, total_gross: 5700, status: 'matched', category: 'pesticide' },
            { product_name: 'Prosaro EC 250ml x4', matched_product_name: 'Prosaro 250 EC', match_confidence: 0.82, quantity: 4, unit: 'l', unit_price: 210, total_gross: 840, status: 'review', category: 'pesticide' },
            { product_name: 'Input Triple 5l', quantity: 5, unit: 'l', unit_price: 168, total_gross: 840, status: 'review', category: 'pesticide' },
          ],
        },
        {
          id: 'imp-3', invoice_number: 'SK/2025/102', supplier_name: 'Stacja Paliw Orlen', invoice_date: '2025-10-14', total_gross: 11780, source: 'ocr', ocr_confidence: 0.91, status: 'pending_review',
          items: [
            { product_name: 'Olej napedowy ON Ekodiesel', matched_product_name: 'Diesel (ON)', match_confidence: 0.88, quantity: 2000, unit: 'l', unit_price: 5.89, total_gross: 11780, status: 'review', category: 'fuel' },
          ],
        },
      ];
      for (const inv of invoices) {
        const { id, ...rest } = inv;
        const ref = db.doc(`${base}/invoices/${id}`);
        batch.set(ref, { ...rest, created_at: now, updated_at: now });
      }

      await batch.commit();

      return {
        seeded: true,
        counts: {
          items: 16,
          movements: 8,
          locations: 6,
          tanks: 3,
          refuelings: 5,
          invoices: 3,
        },
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
