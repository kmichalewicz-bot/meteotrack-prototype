import type { UserId } from '@meteotrack/shared-kernel';
import { createUserId } from '@meteotrack/shared-kernel';
import type { ActivityRepository, LeadRepository, ContactRepository } from '../../../domain/ports/driven';
import type { ImportIdMapRepository } from '../ImportIdMapRepository';
import type { ImportLogRepository } from '../ImportLogRepository';
import type { FirestoreEventPublisher } from '../../messaging/FirestoreEventPublisher';
import type { ImportStats, ImportErrorEntry } from '../types';
import { parseCallsCsv, parseSmsCsv, parseCampaignCsv } from './ConpeekClient';
import { mapConpeekCall } from './ConpeekCallMapper';
import { mapConpeekSms } from './ConpeekSmsMapper';
import { mapConpeekCampaignContact } from './ConpeekCampaignMapper';
import { CreateActivityHandler } from '../../../application/commands/CreateActivityHandler';
import { CreateLeadHandler } from '../../../application/commands/CreateLeadHandler';
import { contactsCol } from '../../persistence/collections';
import type { Firestore } from 'firebase-admin/firestore';

export interface ConpeekImportConfig {
  csvContent?: string;
  importType: 'calls' | 'sms' | 'campaigns';
  defaultOwnerId: string;
  dryRun: boolean;
  initiatedBy: string;
}

export class ConpeekImportOrchestrator {
  constructor(
    private readonly activityRepo: ActivityRepository,
    private readonly leadRepo: LeadRepository,
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
    private readonly idMap: ImportIdMapRepository,
    private readonly importLog: ImportLogRepository,
    private readonly db: Firestore,
  ) {}

  async run(config: ConpeekImportConfig): Promise<string> {
    const logId = await this.importLog.create('conpeek', config.initiatedBy, config.dryRun);
    const ownerId = createUserId(config.defaultOwnerId);
    const stats: ImportStats = { total: 0, imported: 0, skipped: 0, failed: 0 };
    const errors: ImportErrorEntry[] = [];

    // Phone → CRM contactId lookup cache
    const phoneCache = new Map<string, string | null>();
    const lookupContactByPhone = async (phone: string): Promise<string | null> => {
      if (phoneCache.has(phone)) return phoneCache.get(phone)!;
      // Check import_id_map first
      const mapped = await this.idMap.findContactByPhone(phone);
      if (mapped) { phoneCache.set(phone, mapped.crmId); return mapped.crmId; }
      // Fallback: search contacts collection by phone
      const snap = await contactsCol(this.db).where('phone', '==', phone).limit(1).get();
      const crmId = snap.empty ? null : snap.docs[0].id;
      phoneCache.set(phone, crmId);
      return crmId;
    };

    try {
      const csv = config.csvContent ?? '';

      if (config.importType === 'calls') {
        const records = parseCallsCsv(csv);
        for (const rec of records) {
          stats.total++;
          try {
            const existing = await this.idMap.findByExternalId('conpeek', rec.id);
            if (existing) { stats.skipped++; continue; }

            const contactId = await lookupContactByPhone(rec.phone);
            const cmd = mapConpeekCall(rec, ownerId, () => contactId);

            if (config.dryRun) { stats.imported++; continue; }

            const handler = new CreateActivityHandler(this.activityRepo);
            const result = await handler.execute(cmd);
            await this.idMap.save('conpeek', rec.id, 'activity', result.activityId as string);
            stats.imported++;
          } catch (e: any) {
            stats.failed++;
            errors.push({ externalId: rec.id, message: e.message?.slice(0, 200) ?? 'unknown' });
          }
        }
      } else if (config.importType === 'sms') {
        const records = parseSmsCsv(csv);
        for (const rec of records) {
          stats.total++;
          try {
            const existing = await this.idMap.findByExternalId('conpeek', rec.id);
            if (existing) { stats.skipped++; continue; }

            const contactId = await lookupContactByPhone(rec.phone);
            const cmd = mapConpeekSms(rec, ownerId, () => contactId);

            if (config.dryRun) { stats.imported++; continue; }

            const handler = new CreateActivityHandler(this.activityRepo);
            const result = await handler.execute(cmd);
            await this.idMap.save('conpeek', rec.id, 'activity', result.activityId as string);
            stats.imported++;
          } catch (e: any) {
            stats.failed++;
            errors.push({ externalId: rec.id, message: e.message?.slice(0, 200) ?? 'unknown' });
          }
        }
      } else if (config.importType === 'campaigns') {
        const records = parseCampaignCsv(csv);
        for (const rec of records) {
          stats.total++;
          try {
            const existing = await this.idMap.findByExternalId('conpeek', rec.id);
            if (existing) { stats.skipped++; continue; }

            const cmd = mapConpeekCampaignContact(rec, ownerId);

            if (config.dryRun) { stats.imported++; continue; }

            const handler = new CreateLeadHandler(this.leadRepo, this.eventPublisher);
            const result = await handler.execute(cmd);
            await this.idMap.save('conpeek', rec.id, 'lead', result.leadId as string);
            stats.imported++;
          } catch (e: any) {
            stats.failed++;
            errors.push({ externalId: rec.id, message: e.message?.slice(0, 200) ?? 'unknown' });
          }
        }
      }

      await this.importLog.complete(logId, 'completed', stats, errors);
    } catch (e: any) {
      await this.importLog.complete(logId, 'failed', stats, [
        ...errors,
        { externalId: '_global', message: e.message?.slice(0, 300) ?? 'unknown' },
      ]);
    }

    return logId;
  }
}
