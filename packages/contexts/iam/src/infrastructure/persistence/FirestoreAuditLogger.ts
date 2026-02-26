import type * as admin from 'firebase-admin';
import type { AuditLogger, AuditEntry } from '../../domain/ports/driven/AuditLogger';

export class FirestoreAuditLogger implements AuditLogger {
  private readonly COLLECTION = 'audit_logs';

  constructor(
    private readonly db: admin.firestore.Firestore,
  ) {}

  async log(entry: AuditEntry): Promise<void> {
    const { FieldValue } = require('firebase-admin/firestore');

    await this.db.collection(this.COLLECTION).add({
      uid: entry.uid,
      event_type: entry.eventType,
      ip_address: entry.ipAddress,
      user_agent: entry.userAgent,
      metadata: entry.metadata ?? null,
      created_at: FieldValue.serverTimestamp(),
    });
  }
}
