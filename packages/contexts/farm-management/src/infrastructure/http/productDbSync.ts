/**
 * Product DB Sync — Cloud Functions
 *
 * Scheduled and admin-callable functions that keep the Meteotrack global
 * product database in sync with Polish government registries (MRiRW).
 *
 * Collections used:
 *   products/{category}/{productId}            — global product records
 *   system/product-db-sync/registries/{regId}  — per-registry sync metadata
 *   system/product-db-sync/sync-logs/{logId}   — immutable sync log entries
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import type { Firestore, WriteBatch } from 'firebase-admin/firestore';

import { requireAuth, getDb, mapDomainError } from './helpers';
import {
  GovPlRegistryDownloader,
  REGISTRY_CONFIGS,
} from '../external/GovPlRegistryDownloader';
import type {
  RegistryId,
  RegistryConfig,
  DownloadResult,
} from '../external/GovPlRegistryDownloader';
import { XlsxProductParser } from '../external/XlsxProductParser';
import type { ParsedProduct, ParseResult } from '../external/XlsxProductParser';
import {
  productsCol,
  registrySyncDoc,
  syncLogsCol,
} from '../persistence/productCollections';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SyncStats {
  added: number;
  updated: number;
  withdrawn: number;
  unchanged: number;
  errors: number;
}

interface RegistrySyncMeta {
  registryId: RegistryId;
  lastHash: string;
  lastSyncAt: string;
  lastProductCount: number;
  lastSourceUrl: string;
  stats: SyncStats;
}

interface SyncLogEntry {
  registryId: RegistryId;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  status: 'SUCCESS' | 'SKIPPED_SAME_HASH' | 'ERROR';
  stats: SyncStats | null;
  hash: string | null;
  fileSize: number | null;
  error: string | null;
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_BATCH_SIZE = 500;
const ALL_REGISTRY_IDS: RegistryId[] = [
  'mrirw-fertilizers',
  'mrirw-swur',
  'mrirw-ppp',
];

// ---------------------------------------------------------------------------
// 1) syncProductDb — Scheduled (every 7 days at 03:00 UTC)
// ---------------------------------------------------------------------------

export const syncProductDb = onSchedule(
  {
    schedule: 'every 168 hours',
    region: 'europe-west1',
    timeoutSeconds: 540,
    memory: '1GiB',
  },
  async () => {
    const db = getDb();

    for (const registryId of ALL_REGISTRY_IDS) {
      try {
        await syncSingleRegistry(db, registryId);
      } catch (err) {
        // Log error but continue with remaining registries
        console.error(
          `[syncProductDb] Registry ${registryId} failed:`,
          (err as Error).message,
        );
        await writeSyncLog(db, {
          registryId,
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          durationMs: 0,
          status: 'ERROR',
          stats: null,
          hash: null,
          fileSize: null,
          error: (err as Error).message,
          warnings: [],
        });
      }
    }
  },
);

// ---------------------------------------------------------------------------
// 2) syncProductDbManual — Admin-only callable
// ---------------------------------------------------------------------------

export const syncProductDbManual = onCall(
  { region: 'europe-west1', timeoutSeconds: 540, memory: '1GiB' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      requireAdmin(request);

      const db = getDb();
      const { registryId } = request.data as { registryId?: RegistryId };

      const registriesToSync = registryId
        ? [registryId]
        : ALL_REGISTRY_IDS;

      const results: Record<string, SyncStats | { error: string }> = {};

      for (const regId of registriesToSync) {
        if (!REGISTRY_CONFIGS[regId]) {
          results[regId] = { error: `Unknown registry: ${regId}` };
          continue;
        }

        try {
          const stats = await syncSingleRegistry(db, regId);
          results[regId] = stats;
        } catch (err) {
          results[regId] = { error: (err as Error).message };
        }
      }

      return { results };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// 3) getSyncStatus — Admin callable
// ---------------------------------------------------------------------------

export const getSyncStatus = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      requireAdmin(request);

      const db = getDb();

      // Fetch registry metadata
      const registries: Record<string, RegistrySyncMeta | null> = {};

      for (const regId of ALL_REGISTRY_IDS) {
        const doc = await registrySyncDoc(db, regId).get();
        registries[regId] = doc.exists
          ? (doc.data() as RegistrySyncMeta)
          : null;
      }

      // Fetch recent sync logs (last 20)
      const logsSnap = await syncLogsCol(db)
        .orderBy('completedAt', 'desc')
        .limit(20)
        .get();

      const recentLogs = logsSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      return { registries, recentLogs };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// 4) getWithdrawnProducts — Admin callable
//
// Returns products marked as WITHDRAWN that still appear in at least
// one account's inventory. Useful for admin review / notifications.
// ---------------------------------------------------------------------------

export const getWithdrawnProducts = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      requireAdmin(request);

      const db = getDb();
      const { category, limit: rawLimit } = request.data as {
        category?: 'FERTILIZER' | 'PPP';
        limit?: number;
      };

      const queryLimit = Math.min(rawLimit ?? 100, 500);
      const categories = category ? [category] : ['FERTILIZER', 'PPP'];
      const withdrawn: Record<string, unknown>[] = [];

      for (const cat of categories) {
        const snap = await productsCol(db, cat)
          .where('status', '==', 'WITHDRAWN')
          .orderBy('withdrawnAt', 'desc')
          .limit(queryLimit)
          .get();

        for (const doc of snap.docs) {
          withdrawn.push({ id: doc.id, ...doc.data() });
        }
      }

      return { withdrawn, count: withdrawn.length };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// Core sync logic
// ---------------------------------------------------------------------------

async function syncSingleRegistry(
  db: Firestore,
  registryId: RegistryId,
): Promise<SyncStats> {
  const config = REGISTRY_CONFIGS[registryId];
  if (!config) {
    throw new Error(`Unknown registry: ${registryId}`);
  }

  const startedAt = new Date();
  console.log(`[syncProductDb] Starting sync for ${registryId}`);

  // Step 1: Download
  const downloader = new GovPlRegistryDownloader();
  let downloadResult: DownloadResult;

  try {
    downloadResult = await downloader.download(config);
  } catch (err) {
    const logEntry: SyncLogEntry = {
      registryId,
      startedAt: startedAt.toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt.getTime(),
      status: 'ERROR',
      stats: null,
      hash: null,
      fileSize: null,
      error: `Download failed: ${(err as Error).message}`,
      warnings: [],
    };
    await writeSyncLog(db, logEntry);
    throw err;
  }

  // Step 2: Check hash against previous sync
  const metaDoc = await registrySyncDoc(db, registryId).get();
  const prevMeta = metaDoc.exists
    ? (metaDoc.data() as RegistrySyncMeta)
    : null;

  if (prevMeta && prevMeta.lastHash === downloadResult.hash) {
    console.log(`[syncProductDb] ${registryId}: hash unchanged, skipping parse`);

    const logEntry: SyncLogEntry = {
      registryId,
      startedAt: startedAt.toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt.getTime(),
      status: 'SKIPPED_SAME_HASH',
      stats: null,
      hash: downloadResult.hash,
      fileSize: downloadResult.fileSize,
      error: null,
      warnings: [],
    };
    await writeSyncLog(db, logEntry);

    return { added: 0, updated: 0, withdrawn: 0, unchanged: 0, errors: 0 };
  }

  // Step 3: Parse
  const parser = new XlsxProductParser();
  let parseResult: ParseResult;

  if (config.category === 'FERTILIZER') {
    parseResult = parser.parseFertilizers(downloadResult.buffer, config.name);
  } else {
    parseResult = parser.parsePPP(downloadResult.buffer, config.name);
  }

  console.log(
    `[syncProductDb] ${registryId}: parsed ${parseResult.products.length} products ` +
      `(${parseResult.skippedRows} skipped, ${parseResult.warnings.length} warnings)`,
  );

  // Step 4: Diff and apply to Firestore
  const stats = await applyProductsToFirestore(
    db,
    config,
    parseResult.products,
  );

  // Step 5: Update sync metadata
  const meta: RegistrySyncMeta = {
    registryId,
    lastHash: downloadResult.hash,
    lastSyncAt: new Date().toISOString(),
    lastProductCount: parseResult.products.length,
    lastSourceUrl: downloadResult.sourceUrl,
    stats,
  };
  await registrySyncDoc(db, registryId).set(meta, { merge: true });

  // Step 6: Write sync log
  const logEntry: SyncLogEntry = {
    registryId,
    startedAt: startedAt.toISOString(),
    completedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt.getTime(),
    status: 'SUCCESS',
    stats,
    hash: downloadResult.hash,
    fileSize: downloadResult.fileSize,
    error: null,
    warnings: parseResult.warnings.slice(0, 50), // cap warnings for storage
  };
  await writeSyncLog(db, logEntry);

  console.log(
    `[syncProductDb] ${registryId}: done — ` +
      `added=${stats.added} updated=${stats.updated} ` +
      `withdrawn=${stats.withdrawn} unchanged=${stats.unchanged}`,
  );

  return stats;
}

// ---------------------------------------------------------------------------
// Firestore write logic
// ---------------------------------------------------------------------------

/**
 * Apply parsed products to Firestore, computing diff against existing docs.
 *
 * Rules:
 *  - New products are inserted.
 *  - Existing products with changed fields are updated.
 *  - Products that exist in Firestore (for this registry) but are absent
 *    from the new file are marked WITHDRAWN.
 *  - We NEVER delete product documents.
 */
async function applyProductsToFirestore(
  db: Firestore,
  config: RegistryConfig,
  products: ParsedProduct[],
): Promise<SyncStats> {
  const stats: SyncStats = {
    added: 0,
    updated: 0,
    withdrawn: 0,
    unchanged: 0,
    errors: 0,
  };

  const col = productsCol(db, config.category);

  // Build lookup of new products by registration number
  const newProductMap = new Map<string, ParsedProduct>();
  for (const p of products) {
    newProductMap.set(p.registrationNumber, p);
  }

  // Fetch existing products for this registry to detect withdrawals
  const existingSnap = await col
    .where('sourceRegistry', '==', config.name)
    .get();

  const existingByRegNum = new Map<
    string,
    { docId: string; data: Record<string, unknown> }
  >();

  for (const doc of existingSnap.docs) {
    const data = doc.data();
    const regNum = data.registrationNumber as string;
    if (regNum) {
      existingByRegNum.set(regNum, { docId: doc.id, data });
    }
  }

  // Process in batches of MAX_BATCH_SIZE
  let batch: WriteBatch = db.batch();
  let batchCount = 0;

  const flushBatch = async () => {
    if (batchCount > 0) {
      await batch.commit();
      batch = db.batch();
      batchCount = 0;
    }
  };

  const addToBatch = () => {
    batchCount++;
    if (batchCount >= MAX_BATCH_SIZE) {
      return flushBatch();
    }
    return Promise.resolve();
  };

  // Phase 1: Upsert products from the new file
  for (const product of products) {
    try {
      const existing = existingByRegNum.get(product.registrationNumber);

      if (existing) {
        // Check if anything changed
        if (hasProductChanged(existing.data, product)) {
          const docRef = col.doc(existing.docId);
          batch.update(docRef, {
            ...productToFirestoreDoc(product),
            updatedAt: FieldValue.serverTimestamp(),
          });
          await addToBatch();
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      } else {
        // New product
        const docId = sanitizeDocId(
          `${config.id}--${product.registrationNumber}`,
        );
        const docRef = col.doc(docId);
        batch.set(docRef, {
          ...productToFirestoreDoc(product),
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await addToBatch();
        stats.added++;
      }
    } catch (err) {
      console.error(
        `[syncProductDb] Error processing product ${product.registrationNumber}:`,
        (err as Error).message,
      );
      stats.errors++;
    }
  }

  // Phase 2: Mark withdrawn products (exist in Firestore but not in new file)
  for (const [regNum, existing] of existingByRegNum) {
    if (!newProductMap.has(regNum) && existing.data.status !== 'WITHDRAWN') {
      try {
        const docRef = col.doc(existing.docId);
        batch.update(docRef, {
          status: 'WITHDRAWN',
          withdrawnAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await addToBatch();
        stats.withdrawn++;
      } catch (err) {
        console.error(
          `[syncProductDb] Error withdrawing product ${regNum}:`,
          (err as Error).message,
        );
        stats.errors++;
      }
    }
  }

  // Flush remaining
  await flushBatch();

  return stats;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Check whether any relevant field has changed between the Firestore doc
 * and the parsed product.
 */
function hasProductChanged(
  existing: Record<string, unknown>,
  incoming: ParsedProduct,
): boolean {
  if (existing.name !== incoming.name) return true;
  if (existing.manufacturer !== incoming.manufacturer) return true;
  if (existing.status !== incoming.status) return true;

  if (incoming.category === 'FERTILIZER') {
    if ((existing.composition ?? '') !== (incoming.composition ?? '')) return true;
  }

  if (incoming.category === 'PPP') {
    if ((existing.activeSubstance ?? '') !== (incoming.activeSubstance ?? ''))
      return true;
    if ((existing.formulation ?? '') !== (incoming.formulation ?? ''))
      return true;
    if ((existing.phi ?? null) !== (incoming.phi ?? null)) return true;
  }

  return false;
}

/**
 * Convert a ParsedProduct to a flat Firestore document object.
 */
function productToFirestoreDoc(
  product: ParsedProduct,
): Record<string, unknown> {
  const doc: Record<string, unknown> = {
    registrationNumber: product.registrationNumber,
    name: product.name,
    manufacturer: product.manufacturer,
    category: product.category,
    status: product.status,
    sourceRegistry: product.sourceRegistry,
  };

  if (product.composition !== undefined) {
    doc.composition = product.composition;
  }
  if (product.activeSubstance !== undefined) {
    doc.activeSubstance = product.activeSubstance;
  }
  if (product.formulation !== undefined) {
    doc.formulation = product.formulation;
  }
  if (product.phi !== undefined) {
    doc.phi = product.phi;
  }

  // If the product was previously withdrawn but is now back in the registry
  if (product.status === 'ACTIVE') {
    doc.withdrawnAt = null;
  }

  // Searchable lowercase name for client-side prefix search
  doc.nameLower = product.name.toLowerCase();

  return doc;
}

/**
 * Sanitize a string for use as a Firestore document ID.
 * Firestore IDs cannot contain '/', must be < 1500 bytes, etc.
 */
function sanitizeDocId(raw: string): string {
  return raw
    .replace(/[/\\#$[\]*.]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 200);
}

/**
 * Verify caller has admin role via custom claims.
 */
function requireAdmin(request: CallableRequest): void {
  const claims = request.auth?.token;
  if (!claims || claims.role !== 'admin') {
    const { HttpsError } = require('firebase-functions/v2/https');
    throw new HttpsError(
      'permission-denied',
      'Admin role required for this operation',
    );
  }
}

/**
 * Write an immutable sync log entry.
 */
async function writeSyncLog(
  db: Firestore,
  entry: SyncLogEntry,
): Promise<void> {
  try {
    await syncLogsCol(db).add({
      ...entry,
      _createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    // Best-effort logging — don't fail the sync because of a log write error
    console.error(
      '[syncProductDb] Failed to write sync log:',
      (err as Error).message,
    );
  }
}
