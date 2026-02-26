import { createUserId } from '@meteotrack/shared-kernel';
import type { ActivityRepository, ContactRepository } from '../../../domain/ports/driven';
import type { ImportIdMapRepository } from '../ImportIdMapRepository';
import type { ImportLogRepository } from '../ImportLogRepository';
import type { ImportStats, ImportErrorEntry } from '../types';
import { SmsApiClient } from './SmsApiClient';
import { mapSmsApiMessage } from './SmsApiMessageMapper';
import { CreateActivityHandler } from '../../../application/commands/CreateActivityHandler';
import { contactsCol } from '../../persistence/collections';
import type { Firestore } from 'firebase-admin/firestore';

const MAX_RECORDS = 10_000;

export interface SmsApiImportConfig {
  apiToken: string;
  dateFrom?: string;
  dateTo?: string;
  defaultOwnerId: string;
  dryRun: boolean;
  initiatedBy: string;
}

export class SmsApiImportOrchestrator {
  constructor(
    private readonly activityRepo: ActivityRepository,
    private readonly contactRepo: ContactRepository,
    private readonly idMap: ImportIdMapRepository,
    private readonly importLog: ImportLogRepository,
    private readonly db: Firestore,
  ) {}

  async run(config: SmsApiImportConfig): Promise<string> {
    const logId = await this.importLog.create('smsapi', config.initiatedBy, config.dryRun);
    const ownerId = createUserId(config.defaultOwnerId);
    const client = new SmsApiClient(config.apiToken);
    const stats: ImportStats = { total: 0, imported: 0, skipped: 0, failed: 0 };
    const errors: ImportErrorEntry[] = [];

    // Phone → CRM contactId lookup cache
    const phoneCache = new Map<string, string | null>();
    const lookupContactByPhone = async (phone: string): Promise<string | null> => {
      if (phoneCache.has(phone)) return phoneCache.get(phone)!;
      const mapped = await this.idMap.findContactByPhone(phone);
      if (mapped) { phoneCache.set(phone, mapped.crmId); return mapped.crmId; }
      const snap = await contactsCol(this.db).where('phone', '==', phone).limit(1).get();
      const crmId = snap.empty ? null : snap.docs[0].id;
      phoneCache.set(phone, crmId);
      return crmId;
    };

    try {
      // Import sent messages
      await this.importMessages(
        () => client.listSent(config.dateFrom, config.dateTo),
        ownerId,
        lookupContactByPhone,
        config.dryRun,
        stats,
        errors,
      );

      // Import received messages
      await this.importMessages(
        () => client.listReceived(config.dateFrom, config.dateTo),
        ownerId,
        lookupContactByPhone,
        config.dryRun,
        stats,
        errors,
      );

      await this.importLog.complete(logId, 'completed', stats, errors);
    } catch (e: any) {
      await this.importLog.complete(logId, 'failed', stats, [
        ...errors,
        { externalId: '_global', message: e.message?.slice(0, 300) ?? 'unknown' },
      ]);
    }

    return logId;
  }

  private async importMessages(
    fetchFn: () => Promise<{ list: Array<{ id: string; content: string; phoneNumber: string; direction: 'sent' | 'received'; date: string; status: string }>; size: number }>,
    ownerId: ReturnType<typeof createUserId>,
    lookupContactByPhone: (phone: string) => Promise<string | null>,
    dryRun: boolean,
    stats: ImportStats,
    errors: ImportErrorEntry[],
  ): Promise<void> {
    const response = await fetchFn();
    for (const msg of response.list) {
      if (stats.total >= MAX_RECORDS) return;
      stats.total++;
      try {
        const existing = await this.idMap.findByExternalId('smsapi', msg.id);
        if (existing) { stats.skipped++; continue; }

        const contactId = await lookupContactByPhone(msg.phoneNumber);
        const cmd = mapSmsApiMessage(msg, ownerId, () => contactId);

        if (dryRun) { stats.imported++; continue; }

        const handler = new CreateActivityHandler(this.activityRepo);
        const result = await handler.execute(cmd);
        await this.idMap.save('smsapi', msg.id, 'activity', result.activityId as string);
        stats.imported++;
      } catch (e: any) {
        stats.failed++;
        errors.push({ externalId: msg.id, message: e.message?.slice(0, 200) ?? 'unknown' });
      }
    }
  }
}
