import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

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
// helpers
// ---------------------------------------------------------------------------

function farmBase(accountId: string, farmId: string) {
  return `accounts/${accountId}/farms/${farmId}`;
}

// ---------------------------------------------------------------------------
// createFuelTank (enhanced with status + config_version + initial revision)
// ---------------------------------------------------------------------------

export const createFuelTank = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        name: string;
        fuel_type: string;
        capacity_liters: number;
        current_level_liters?: number;
        low_level_threshold_pct?: number;
        cost_per_liter?: number;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const currentLevel = data.current_level_liters ?? data.capacity_liters;
      const pct = Math.round((currentLevel / data.capacity_liters) * 100);

      const tankData = {
        name: data.name,
        fuel_type: data.fuel_type,
        capacity_liters: data.capacity_liters,
        current_level_liters: currentLevel,
        current_level_pct: pct,
        low_level_threshold_pct: data.low_level_threshold_pct ?? 20,
        cost_per_liter: data.cost_per_liter ?? 0,
        last_reading_date: new Date().toISOString(),
        status: 'active' as const,
        config_version: 1,
      };

      const ref = db.collection(`${base}/fuel_tanks`).doc();
      const entityPath = `${base}/fuel_tanks/${ref.id}`;

      await db.runTransaction(async (tx) => {
        tx.set(ref, {
          ...tankData,
          created_at: FieldValue.serverTimestamp(),
          updated_at: FieldValue.serverTimestamp(),
        });
        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: 1,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'create',
          change_summary: `Utworzono zbiornik "${data.name}"`,
          snapshot: tankData,
        });
      });

      return { tankId: ref.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// updateFuelTank
// ---------------------------------------------------------------------------

export const updateFuelTank = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        tank_id: string;
        name?: string;
        fuel_type?: string;
        capacity_liters?: number;
        low_level_threshold_pct?: number;
        cost_per_liter?: number;
        change_summary?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const tankRef = db.doc(`${base}/fuel_tanks/${data.tank_id}`);
      const entityPath = `${base}/fuel_tanks/${data.tank_id}`;

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(tankRef);
        if (!snap.exists) throw new Error(`Fuel tank ${data.tank_id} not found`);
        const current = snap.data()!;

        if (current.status === 'archived') {
          throw new Error('Cannot update an archived fuel tank');
        }

        const newVersion = ((current.config_version as number) || 0) + 1;

        const updates: Record<string, unknown> = {
          config_version: newVersion,
          updated_at: FieldValue.serverTimestamp(),
        };
        if (data.name !== undefined) updates.name = data.name;
        if (data.fuel_type !== undefined) updates.fuel_type = data.fuel_type;
        if (data.capacity_liters !== undefined) {
          updates.capacity_liters = data.capacity_liters;
          const level = current.current_level_liters as number;
          updates.current_level_pct = Math.round((level / data.capacity_liters) * 100);
        }
        if (data.low_level_threshold_pct !== undefined) updates.low_level_threshold_pct = data.low_level_threshold_pct;
        if (data.cost_per_liter !== undefined) updates.cost_per_liter = data.cost_per_liter;

        tx.update(tankRef, updates);

        const { created_at: _ca, updated_at: _ua, ...currentFields } = current as Record<string, unknown>;
        const merged = { ...currentFields, ...updates };

        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: newVersion,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'update',
          change_summary: data.change_summary || 'Zaktualizowano zbiornik',
          snapshot: merged,
        });
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// archiveFuelTank (soft delete)
// ---------------------------------------------------------------------------

export const archiveFuelTank = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        tank_id: string;
        reason?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const tankRef = db.doc(`${base}/fuel_tanks/${data.tank_id}`);
      const entityPath = `${base}/fuel_tanks/${data.tank_id}`;

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(tankRef);
        if (!snap.exists) throw new Error(`Fuel tank ${data.tank_id} not found`);
        const current = snap.data()!;

        if (current.status === 'archived') {
          throw new Error('Fuel tank is already archived');
        }

        const newVersion = ((current.config_version as number) || 0) + 1;

        tx.update(tankRef, {
          status: 'archived',
          config_version: newVersion,
          updated_at: FieldValue.serverTimestamp(),
        });

        const { created_at: _ca, updated_at: _ua, ...snapshotFields } = current as Record<string, unknown>;
        const snapshot = { ...snapshotFields, status: 'archived', config_version: newVersion };

        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: newVersion,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'archive',
          change_summary: data.reason || 'Zarchiwizowano zbiornik',
          snapshot,
        });
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// restoreFuelTank (unarchive OR rollback to specific version)
// ---------------------------------------------------------------------------

export const restoreFuelTank = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        tank_id: string;
        target_version?: number;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const tankRef = db.doc(`${base}/fuel_tanks/${data.tank_id}`);
      const entityPath = `${base}/fuel_tanks/${data.tank_id}`;

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(tankRef);
        if (!snap.exists) throw new Error(`Fuel tank ${data.tank_id} not found`);
        const current = snap.data()!;
        const newVersion = ((current.config_version as number) || 0) + 1;

        let restoredData: Record<string, unknown>;
        let changeType: 'restore' | 'rollback';
        let changeSummary: string;

        if (data.target_version != null) {
          // Rollback to specific version (forward-only: creates new version with old snapshot)
          const revSnap = await tx.get(
            db.collection(`${entityPath}/revisions`)
              .where('version', '==', data.target_version)
              .limit(1),
          );
          if (revSnap.empty) {
            throw new Error(`Revision version ${data.target_version} not found`);
          }
          const revData = revSnap.docs[0].data();
          restoredData = revData.snapshot as Record<string, unknown>;
          restoredData.config_version = newVersion;
          restoredData.status = 'active';
          changeType = 'rollback';
          changeSummary = `Przywrocono do wersji ${data.target_version}`;
        } else {
          // Simple unarchive
          if (current.status !== 'archived') {
            throw new Error('Fuel tank is not archived');
          }
          const { created_at: _ca2, updated_at: _ua2, ...currentRest } = current as Record<string, unknown>;
          restoredData = { ...currentRest };
          restoredData.status = 'active';
          restoredData.config_version = newVersion;
          changeType = 'restore';
          changeSummary = 'Przywrocono zbiornik z archiwum';
        }

        const { config_version: _cv, status: _st, ...fieldsToWrite } = restoredData;
        tx.update(tankRef, {
          ...fieldsToWrite,
          status: 'active',
          config_version: newVersion,
          updated_at: FieldValue.serverTimestamp(),
        });

        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: newVersion,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: changeType,
          change_summary: changeSummary,
          snapshot: restoredData,
        });
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getFuelTankHistory
// ---------------------------------------------------------------------------

export const getFuelTankHistory = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        tank_id: string;
        limit?: number;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.read');

      const base = farmBase(accountId as string, data.farm_id);
      const entityPath = `${base}/fuel_tanks/${data.tank_id}`;

      const snap = await db
        .collection(`${entityPath}/revisions`)
        .orderBy('version', 'desc')
        .limit(data.limit ?? 20)
        .get();

      const revisions = snap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));
      return { revisions };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// createStorageLocation
// ---------------------------------------------------------------------------

export const createStorageLocation = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        name: string;
        type: string;
        capacity_info?: string;
        notes?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const locData = {
        name: data.name,
        type: data.type,
        capacity_info: data.capacity_info ?? null,
        notes: data.notes ?? null,
        status: 'active' as const,
        config_version: 1,
      };

      const ref = db.collection(`${base}/storage_locations`).doc();
      const entityPath = `${base}/storage_locations/${ref.id}`;

      await db.runTransaction(async (tx) => {
        tx.set(ref, {
          ...locData,
          created_at: FieldValue.serverTimestamp(),
          updated_at: FieldValue.serverTimestamp(),
        });
        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: 1,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'create',
          change_summary: `Utworzono lokalizacje "${data.name}"`,
          snapshot: locData,
        });
      });

      return { locationId: ref.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// updateStorageLocation
// ---------------------------------------------------------------------------

export const updateStorageLocation = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        location_id: string;
        name?: string;
        type?: string;
        capacity_info?: string;
        notes?: string;
        change_summary?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const locRef = db.doc(`${base}/storage_locations/${data.location_id}`);
      const entityPath = `${base}/storage_locations/${data.location_id}`;

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(locRef);
        if (!snap.exists) throw new Error(`Storage location ${data.location_id} not found`);
        const current = snap.data()!;

        if (current.status === 'archived') {
          throw new Error('Cannot update an archived storage location');
        }

        const newVersion = ((current.config_version as number) || 0) + 1;
        const updates: Record<string, unknown> = {
          config_version: newVersion,
          updated_at: FieldValue.serverTimestamp(),
        };
        if (data.name !== undefined) updates.name = data.name;
        if (data.type !== undefined) updates.type = data.type;
        if (data.capacity_info !== undefined) updates.capacity_info = data.capacity_info;
        if (data.notes !== undefined) updates.notes = data.notes;

        tx.update(locRef, updates);

        const { created_at: _ca3, updated_at: _ua3, ...locFields } = current as Record<string, unknown>;
        const merged = { ...locFields, ...updates };

        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: newVersion,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'update',
          change_summary: data.change_summary || 'Zaktualizowano lokalizacje',
          snapshot: merged,
        });
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// archiveStorageLocation
// ---------------------------------------------------------------------------

export const archiveStorageLocation = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();
      const uid = request.auth!.uid;

      const data = request.data as {
        farm_id: string;
        location_id: string;
        reason?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      const locRef = db.doc(`${base}/storage_locations/${data.location_id}`);
      const entityPath = `${base}/storage_locations/${data.location_id}`;

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(locRef);
        if (!snap.exists) throw new Error(`Storage location ${data.location_id} not found`);
        const current = snap.data()!;

        if (current.status === 'archived') {
          throw new Error('Storage location is already archived');
        }

        const newVersion = ((current.config_version as number) || 0) + 1;

        tx.update(locRef, {
          status: 'archived',
          config_version: newVersion,
          updated_at: FieldValue.serverTimestamp(),
        });

        const { created_at: _ca2, updated_at: _ua2, ...snapshotFields2 } = current as Record<string, unknown>;
        const snapshot = { ...snapshotFields2, status: 'archived', config_version: newVersion };

        const revRef = db.collection(`${entityPath}/revisions`).doc();
        tx.set(revRef, {
          version: newVersion,
          created_at: FieldValue.serverTimestamp(),
          created_by: uid,
          change_type: 'archive',
          change_summary: data.reason || 'Zarchiwizowano lokalizacje',
          snapshot,
        });
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// updateInventoryItem (metadata-only)
// ---------------------------------------------------------------------------

export const updateInventoryItem = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        item_id: string;
        product_name?: string;
        category?: string;
        low_stock_threshold?: number | null;
        storage_location_id?: string | null;
        notes?: string | null;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.update');

      const base = farmBase(accountId as string, data.farm_id);
      const itemRef = db.doc(`${base}/inventory_items/${data.item_id}`);
      const snap = await itemRef.get();

      if (!snap.exists) throw new Error(`Inventory item ${data.item_id} not found`);

      const updates: Record<string, unknown> = {
        updated_at: FieldValue.serverTimestamp(),
      };
      if (data.product_name !== undefined) updates.product_name = data.product_name;
      if (data.category !== undefined) updates.category = data.category;
      if (data.low_stock_threshold !== undefined) updates.low_stock_threshold = data.low_stock_threshold;
      if (data.storage_location_id !== undefined) updates.storage_location_id = data.storage_location_id;
      if (data.notes !== undefined) updates.notes = data.notes;

      await itemRef.update(updates);

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
