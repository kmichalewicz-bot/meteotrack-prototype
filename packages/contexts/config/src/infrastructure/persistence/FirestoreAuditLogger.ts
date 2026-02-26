import type { ConfigAuditLogger } from '../../domain/ports/driven/AuditLogger';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from './FirebaseInit';

export class FirestoreConfigAuditLogger implements ConfigAuditLogger {
  async log(
    uid: string,
    action: string,
    ipAddress: string,
    userAgent: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await db.collection('audit_logs').add({
      uid,
      event_type: 'profile_updated',
      action,
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata: metadata ?? null,
      created_at: FieldValue.serverTimestamp(),
    });
  }
}
