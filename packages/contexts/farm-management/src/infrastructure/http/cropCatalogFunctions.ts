import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';

import { FieldValue } from 'firebase-admin/firestore';
import type { Firestore } from 'firebase-admin/firestore';

import { FirestoreCropCatalogRepository } from '../persistence/FirestoreCropCatalogRepository';
import {
  cropCatalogCropTypesCol,
  cropCatalogVersionsCol,
} from '../persistence/collections';
import type { CropTypeConfig, CropGroup, CropVarietyConfig } from '../../domain/entities/CropCatalogConfig';
import { requireAuth, getDb, mapDomainError } from './helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Assert the caller has admin privileges.
 * Checks custom claims for staff admin role.
 */
function requireAdmin(request: CallableRequest): void {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const claims = request.auth.token;
  if (claims.user_type !== 'staff' || claims.staff_role !== 'admin') {
    throw new HttpsError(
      'permission-denied',
      'Only administrators can manage the crop catalog',
    );
  }
}

// ---------------------------------------------------------------------------
// listCropTypes
// ---------------------------------------------------------------------------

export const listCropTypes = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const db = getDb();

      const repo = new FirestoreCropCatalogRepository(db);
      const cropTypes = await repo.listCropTypes();

      return { cropTypes };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// saveCropType
// ---------------------------------------------------------------------------

export const saveCropType = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      requireAdmin(request);
      const db = getDb();

      const data = request.data as {
        id: string;
        name: string;
        nameKey: string;
        group: CropGroup;
        isWinter: boolean;
        sowingMonthStart: number;
        sowingMonthEnd: number;
        harvestMonthStart: number;
        harvestMonthEnd: number;
        isActive: boolean;
        sortOrder: number;
        varieties?: CropTypeConfig['varieties'];
      };

      const crop: CropTypeConfig = {
        id: data.id,
        name: data.name,
        nameKey: data.nameKey,
        group: data.group,
        isWinter: data.isWinter,
        sowingMonthStart: data.sowingMonthStart,
        sowingMonthEnd: data.sowingMonthEnd,
        harvestMonthStart: data.harvestMonthStart,
        harvestMonthEnd: data.harvestMonthEnd,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
        varieties: data.varieties ?? [],
      };

      const repo = new FirestoreCropCatalogRepository(db);
      await repo.saveCropType(crop);

      return { success: true, id: crop.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// deleteCropType
// ---------------------------------------------------------------------------

export const deleteCropType = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      requireAdmin(request);
      const db = getDb();

      const data = request.data as { id: string };

      const repo = new FirestoreCropCatalogRepository(db);
      await repo.deleteCropType(data.id);

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// Version snapshot helpers
// ---------------------------------------------------------------------------

const MAX_VERSIONS = 50;

async function readAllCropTypes(db: Firestore): Promise<CropTypeConfig[]> {
  const snap = await cropCatalogCropTypesCol(db).orderBy('sortOrder', 'asc').get();
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name,
      nameKey: data.nameKey,
      group: data.group,
      isWinter: data.isWinter,
      sowingMonthStart: data.sowingMonthStart,
      sowingMonthEnd: data.sowingMonthEnd,
      harvestMonthStart: data.harvestMonthStart,
      harvestMonthEnd: data.harvestMonthEnd,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
      varieties: data.varieties ?? [],
    } as CropTypeConfig;
  });
}

async function createSnapshot(
  db: Firestore,
  description: string,
  createdBy: string,
): Promise<string> {
  const cropTypes = await readAllCropTypes(db);
  const varietyCount = cropTypes.reduce((sum, c) => sum + c.varieties.length, 0);

  const ref = cropCatalogVersionsCol(db).doc();
  await ref.set({
    createdAt: FieldValue.serverTimestamp(),
    createdBy,
    description,
    cropCount: cropTypes.length,
    varietyCount,
    snapshot: JSON.parse(JSON.stringify(cropTypes)),
  });

  // Prune old versions — keep only the most recent MAX_VERSIONS
  const allVersions = await cropCatalogVersionsCol(db)
    .orderBy('createdAt', 'desc')
    .get();

  if (allVersions.size > MAX_VERSIONS) {
    const batch = db.batch();
    allVersions.docs.slice(MAX_VERSIONS).forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  return ref.id;
}

// ---------------------------------------------------------------------------
// listCropCatalogVersions
// ---------------------------------------------------------------------------

export const listCropCatalogVersions = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const db = getDb();

      const snap = await cropCatalogVersionsCol(db)
        .orderBy('createdAt', 'desc')
        .limit(MAX_VERSIONS)
        .get();

      const versions = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? null,
          createdBy: data.createdBy,
          description: data.description,
          cropCount: data.cropCount,
          varietyCount: data.varietyCount,
        };
      });

      return { versions };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// createCropCatalogVersion
// ---------------------------------------------------------------------------

export const createCropCatalogVersion = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      requireAdmin(request);
      const db = getDb();

      const data = request.data as { description: string };
      if (!data.description?.trim()) {
        throw new HttpsError('invalid-argument', 'Description is required');
      }

      const versionId = await createSnapshot(db, data.description.trim(), uid);
      return { versionId };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// rollbackCropCatalogVersion
// ---------------------------------------------------------------------------

export const rollbackCropCatalogVersion = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      requireAdmin(request);
      const db = getDb();

      const data = request.data as { versionId: string };
      if (!data.versionId) {
        throw new HttpsError('invalid-argument', 'versionId is required');
      }

      // Read the target version
      const versionDoc = await cropCatalogVersionsCol(db).doc(data.versionId).get();
      if (!versionDoc.exists) {
        throw new HttpsError('not-found', 'Version not found');
      }

      const versionData = versionDoc.data()!;
      const snapshotCrops = versionData.snapshot as CropTypeConfig[];

      // Auto-snapshot current state before rollback
      await createSnapshot(db, 'Auto-snapshot przed rollback', uid);

      // Delete all current crop_types
      const currentDocs = await cropCatalogCropTypesCol(db).get();
      const deleteBatch = db.batch();
      currentDocs.docs.forEach((d) => deleteBatch.delete(d.ref));
      await deleteBatch.commit();

      // Batch-write snapshot data
      const writeBatch = db.batch();
      for (const crop of snapshotCrops) {
        const ref = cropCatalogCropTypesCol(db).doc(crop.id);
        const { id: _id, ...docData } = crop;
        writeBatch.set(ref, docData);
      }
      await writeBatch.commit();

      return { success: true, restoredCount: snapshotCrops.length };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// syncCropCatalogFromCoboru
// ---------------------------------------------------------------------------

interface CoboruSyncVariety {
  name: string;
  crop: string;
  qualityClass?: string;
  yearRecommended: number;
  breeder?: string;
  traits: {
    yieldPotential: number;
    winterHardiness?: number;
    diseaseResistance?: number;
    lodgingResistance?: number;
    proteinContent?: number;
  };
}

export const syncCropCatalogFromCoboru = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const uid = requireAuth(request);
      requireAdmin(request);
      const db = getDb();

      const data = request.data as {
        varieties: CoboruSyncVariety[];
        source?: string;
      };

      if (!Array.isArray(data.varieties) || data.varieties.length === 0) {
        throw new HttpsError('invalid-argument', 'Varieties array is required');
      }

      // Auto-snapshot current state before sync
      await createSnapshot(
        db,
        `Auto-snapshot przed COBORU sync${data.source ? ` (${data.source})` : ''}`,
        uid,
      );

      // Read current crop types
      const repo = new FirestoreCropCatalogRepository(db);
      const currentCrops = await repo.listCropTypes();

      // Group incoming varieties by crop name
      const varietiesByCrop = new Map<string, CoboruSyncVariety[]>();
      for (const v of data.varieties) {
        const list = varietiesByCrop.get(v.crop) ?? [];
        list.push(v);
        varietiesByCrop.set(v.crop, list);
      }

      let added = 0;
      let updated = 0;
      let deactivated = 0;

      const batch = db.batch();

      for (const crop of currentCrops) {
        const incomingVarieties = varietiesByCrop.get(crop.name);
        if (!incomingVarieties) continue;

        const incomingNames = new Set(incomingVarieties.map((v) => v.name));
        const existingByName = new Map(crop.varieties.map((v) => [v.name, v]));

        const mergedVarieties: CropVarietyConfig[] = [];

        // Process incoming varieties
        for (const iv of incomingVarieties) {
          const existing = existingByName.get(iv.name);
          if (existing) {
            // Update existing variety
            mergedVarieties.push({
              ...existing,
              breeder: iv.breeder ?? existing.breeder,
              yearRegistered: iv.yearRecommended ?? existing.yearRegistered,
              isActive: true,
            });
            updated++;
          } else {
            // Add new variety
            mergedVarieties.push({
              id: `var-${crop.id}-${iv.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`,
              name: iv.name,
              breeder: iv.breeder,
              yearRegistered: iv.yearRecommended,
              isActive: true,
            });
            added++;
          }
        }

        // Soft-deactivate varieties not present in COBORU data
        for (const existing of crop.varieties) {
          if (!incomingNames.has(existing.name)) {
            mergedVarieties.push({ ...existing, isActive: false });
            deactivated++;
          }
        }

        // Write back
        const ref = cropCatalogCropTypesCol(db).doc(crop.id);
        batch.update(ref, { varieties: JSON.parse(JSON.stringify(mergedVarieties)) });
      }

      await batch.commit();

      const totalVarieties = currentCrops.reduce((sum, c) => {
        const incoming = varietiesByCrop.get(c.name);
        return sum + (incoming?.length ?? 0);
      }, 0);

      return { added, updated, deactivated, totalVarieties: totalVarieties + added };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
