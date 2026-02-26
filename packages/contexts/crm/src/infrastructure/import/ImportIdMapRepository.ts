import type { Firestore } from 'firebase-admin/firestore';
import { importIdMapCol } from '../persistence/collections';
import type { ImportIdMapDoc, ImportSource, ImportEntityType } from './types';

/**
 * Repository for the `_import_id_map` collection.
 *
 * Provides dedup lookup: given a source + externalId, resolve to an existing CRM entity id.
 */
export class ImportIdMapRepository {
  constructor(private readonly db: Firestore) {}

  /**
   * Compute a deterministic document ID from source + externalId.
   */
  private docId(source: ImportSource, externalId: string): string {
    return `${source}_${externalId}`;
  }

  /**
   * Look up a mapping by source + externalId.
   * Returns null if no mapping exists (i.e. entity was never imported).
   */
  async findByExternalId(
    source: ImportSource,
    externalId: string,
  ): Promise<ImportIdMapDoc | null> {
    const snap = await importIdMapCol(this.db).doc(this.docId(source, externalId)).get();
    if (!snap.exists) return null;
    return snap.data() as ImportIdMapDoc;
  }

  /**
   * Look up a CRM contact by phone number across all sources.
   * Useful for Conpeek / SMSAPI where the only identifier is a phone number.
   */
  async findContactByPhone(phone: string): Promise<ImportIdMapDoc | null> {
    const snap = await importIdMapCol(this.db)
      .where('entityType', '==', 'contact')
      .where('externalId', '==', phone)
      .limit(1)
      .get();
    if (snap.empty) return null;
    return snap.docs[0].data() as ImportIdMapDoc;
  }

  /**
   * Save (upsert) a mapping.
   */
  async save(
    source: ImportSource,
    externalId: string,
    entityType: ImportEntityType,
    crmId: string,
  ): Promise<void> {
    const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
    const doc: ImportIdMapDoc = {
      source,
      externalId,
      entityType,
      crmId,
      importedAt: now,
      lastSyncAt: now,
    };
    await importIdMapCol(this.db).doc(this.docId(source, externalId)).set(doc, { merge: true });
  }

  /**
   * Update lastSyncAt for an existing mapping.
   */
  async touch(source: ImportSource, externalId: string): Promise<void> {
    const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
    await importIdMapCol(this.db)
      .doc(this.docId(source, externalId))
      .update({ lastSyncAt: now });
  }
}
