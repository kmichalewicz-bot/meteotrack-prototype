import type { Firestore } from 'firebase-admin/firestore';
import { importLogsCol } from '../persistence/collections';
import type { ImportLogDoc, ImportSource, ImportStats, ImportErrorEntry } from './types';

/**
 * Repository for the `_import_logs` collection.
 *
 * Tracks every import run: who started it, stats, errors, etc.
 */
export class ImportLogRepository {
  constructor(private readonly db: Firestore) {}

  /**
   * Create a new import log in "running" state. Returns the generated log ID.
   */
  async create(
    source: ImportSource,
    initiatedBy: string,
    dryRun: boolean,
  ): Promise<string> {
    const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
    const doc: ImportLogDoc = {
      source,
      startedAt: now,
      completedAt: null,
      status: 'running',
      initiatedBy,
      dryRun,
      stats: { total: 0, imported: 0, skipped: 0, failed: 0 },
      errors: [],
    };
    const ref = await importLogsCol(this.db).add(doc);
    return ref.id;
  }

  /**
   * Mark the import as completed (or failed) and write final stats.
   */
  async complete(
    logId: string,
    status: 'completed' | 'failed',
    stats: ImportStats,
    errors: ImportErrorEntry[],
  ): Promise<void> {
    const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
    await importLogsCol(this.db).doc(logId).update({
      completedAt: now,
      status,
      stats,
      errors: errors.slice(0, 200), // cap stored errors
    });
  }

  /**
   * Get a single import log by ID.
   */
  async findById(logId: string): Promise<(ImportLogDoc & { id: string }) | null> {
    const snap = await importLogsCol(this.db).doc(logId).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...(snap.data() as ImportLogDoc) };
  }

  /**
   * List recent import logs, most recent first.
   */
  async listRecent(limit = 20): Promise<Array<ImportLogDoc & { id: string }>> {
    const snap = await importLogsCol(this.db)
      .orderBy('startedAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ImportLogDoc) }));
  }
}
