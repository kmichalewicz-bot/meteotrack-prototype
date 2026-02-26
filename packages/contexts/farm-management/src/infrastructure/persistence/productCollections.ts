/**
 * Firestore collection path helpers for the global product database.
 *
 * Layout:
 *   products/{category}/{productId}
 *     — Global product records (FERTILIZER, PPP).
 *       Category is the top-level grouping; productId is a deterministic
 *       slug derived from registryId + registrationNumber.
 *
 *   system/product-db-sync                          — parent doc (may be empty)
 *   system/product-db-sync/registries/{registryId}  — per-registry sync metadata
 *   system/product-db-sync/sync-logs/{logId}        — immutable sync log entries
 */

import type { Firestore } from 'firebase-admin/firestore';
import type { RegistryId } from '../external/GovPlRegistryDownloader';

// ---------------------------------------------------------------------------
// Product catalogue
// ---------------------------------------------------------------------------

/**
 * Collection of products within a category.
 *
 * @example productsCol(db, 'FERTILIZER')  => products/FERTILIZER
 * @example productsCol(db, 'PPP')         => products/PPP
 */
export function productsCol(db: Firestore, category: string) {
  return db.collection(`products/${category}/items`);
}

export function productDoc(
  db: Firestore,
  category: string,
  productId: string,
) {
  return productsCol(db, category).doc(productId);
}

// ---------------------------------------------------------------------------
// Sync metadata
// ---------------------------------------------------------------------------

/**
 * Parent document for the product-db-sync system.
 */
export function productDbSyncDoc(db: Firestore) {
  return db.doc('system/product-db-sync');
}

/**
 * Per-registry sync metadata document.
 */
export function registrySyncDoc(db: Firestore, registryId: RegistryId) {
  return db.doc(`system/product-db-sync/registries/${registryId}`);
}

/**
 * Collection of per-registry metadata documents.
 */
export function registrySyncCol(db: Firestore) {
  return db.collection('system/product-db-sync/registries');
}

// ---------------------------------------------------------------------------
// Sync logs
// ---------------------------------------------------------------------------

/**
 * Immutable sync log entries.
 */
export function syncLogsCol(db: Firestore) {
  return db.collection('system/product-db-sync/sync-logs');
}

export function syncLogDoc(db: Firestore, logId: string) {
  return syncLogsCol(db).doc(logId);
}
