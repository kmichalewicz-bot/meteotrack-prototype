import type { UserId } from '@meteotrack/shared-kernel';
import { createUserId } from '@meteotrack/shared-kernel';
import type { ContactRepository, CompanyRepository, DealRepository, ActivityRepository, CrmProductRepository } from '../../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../messaging/FirestoreEventPublisher';
import type { ImportIdMapRepository } from '../ImportIdMapRepository';
import type { ImportLogRepository } from '../ImportLogRepository';
import type { ImportStats, ImportErrorEntry } from '../types';
import { HubSpotClient } from './HubSpotClient';
import { mapHubSpotCompany } from './HubSpotCompanyMapper';
import { mapHubSpotContact } from './HubSpotContactMapper';
import { mapHubSpotDeal } from './HubSpotDealMapper';
import { mapHubSpotProduct } from './HubSpotProductMapper';
import { mapHubSpotEngagement } from './HubSpotActivityMapper';
import { CreateCompanyHandler } from '../../../application/commands/CreateCompanyHandler';
import { CreateContactHandler } from '../../../application/commands/CreateContactHandler';
import { CreateDealHandler } from '../../../application/commands/CreateDealHandler';
import { CreateProductHandler } from '../../../application/commands/CreateProductHandler';
import { CreateActivityHandler } from '../../../application/commands/CreateActivityHandler';

const MAX_RECORDS = 10_000;

export interface HubSpotImportConfig {
  apiKey: string;
  pipelineId: string;
  defaultStageId: string;
  defaultOwnerId: string;
  dryRun: boolean;
  initiatedBy: string;
}

export class HubSpotImportOrchestrator {
  constructor(
    private readonly contactRepo: ContactRepository,
    private readonly companyRepo: CompanyRepository,
    private readonly dealRepo: DealRepository,
    private readonly activityRepo: ActivityRepository,
    private readonly productRepo: CrmProductRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
    private readonly idMap: ImportIdMapRepository,
    private readonly importLog: ImportLogRepository,
  ) {}

  async run(config: HubSpotImportConfig): Promise<string> {
    const logId = await this.importLog.create('hubspot', config.initiatedBy, config.dryRun);
    const client = new HubSpotClient(config.apiKey);
    const ownerId = createUserId(config.defaultOwnerId);
    const stats: ImportStats = { total: 0, imported: 0, skipped: 0, failed: 0 };
    const errors: ImportErrorEntry[] = [];

    // In-memory lookup cache: hubspot ID → CRM ID
    const companyMap = new Map<string, string>();
    const contactMap = new Map<string, string>();
    const dealMap = new Map<string, string>();

    try {
      // 1. Companies
      await this.paginate(client.listCompanies.bind(client), async (hs) => {
        stats.total++;
        try {
          const existing = await this.idMap.findByExternalId('hubspot', hs.id);
          if (existing) { stats.skipped++; companyMap.set(hs.id, existing.crmId); return; }

          const cmd = mapHubSpotCompany(hs, ownerId);
          if (config.dryRun) { stats.imported++; return; }

          const handler = new CreateCompanyHandler(this.companyRepo, this.eventPublisher);
          const result = await handler.execute(cmd);
          const crmId = result.companyId as string;

          await this.idMap.save('hubspot', hs.id, 'company', crmId);
          companyMap.set(hs.id, crmId);
          stats.imported++;
        } catch (e: any) {
          stats.failed++;
          errors.push({ externalId: hs.id, message: e.message?.slice(0, 200) ?? 'unknown' });
        }
      });

      // 2. Contacts
      await this.paginate(client.listContacts.bind(client), async (hs) => {
        stats.total++;
        try {
          const existing = await this.idMap.findByExternalId('hubspot', hs.id);
          if (existing) { stats.skipped++; contactMap.set(hs.id, existing.crmId); return; }

          const cmd = mapHubSpotContact(hs, ownerId, (hsCompanyId) => companyMap.get(hsCompanyId) ?? null);
          if (config.dryRun) { stats.imported++; return; }

          const handler = new CreateContactHandler(this.contactRepo, this.eventPublisher);
          const result = await handler.execute(cmd);
          const crmId = result.contactId as string;

          await this.idMap.save('hubspot', hs.id, 'contact', crmId);
          contactMap.set(hs.id, crmId);
          stats.imported++;
        } catch (e: any) {
          stats.failed++;
          errors.push({ externalId: hs.id, message: e.message?.slice(0, 200) ?? 'unknown' });
        }
      });

      // 3. Products
      await this.paginate(client.listProducts.bind(client), async (hs) => {
        stats.total++;
        try {
          const existing = await this.idMap.findByExternalId('hubspot', hs.id);
          if (existing) { stats.skipped++; return; }

          const cmd = mapHubSpotProduct(hs);
          if (config.dryRun) { stats.imported++; return; }

          const handler = new CreateProductHandler(this.productRepo);
          const result = await handler.execute(cmd);
          const crmId = result.productId as string;

          await this.idMap.save('hubspot', hs.id, 'product', crmId);
          stats.imported++;
        } catch (e: any) {
          stats.failed++;
          errors.push({ externalId: hs.id, message: e.message?.slice(0, 200) ?? 'unknown' });
        }
      });

      // 4. Deals
      await this.paginate(client.listDeals.bind(client), async (hs) => {
        stats.total++;
        try {
          const existing = await this.idMap.findByExternalId('hubspot', hs.id);
          if (existing) { stats.skipped++; dealMap.set(hs.id, existing.crmId); return; }

          const cmd = mapHubSpotDeal(
            hs,
            ownerId,
            config.pipelineId,
            config.defaultStageId,
            (hsId) => companyMap.get(hsId) ?? null,
            (hsId) => contactMap.get(hsId) ?? null,
          );
          if (!cmd) { stats.skipped++; return; }
          if (config.dryRun) { stats.imported++; return; }

          const handler = new CreateDealHandler(this.dealRepo, this.eventPublisher);
          const result = await handler.execute(cmd);
          const crmId = result.dealId as string;

          await this.idMap.save('hubspot', hs.id, 'deal', crmId);
          dealMap.set(hs.id, crmId);
          stats.imported++;
        } catch (e: any) {
          stats.failed++;
          errors.push({ externalId: hs.id, message: e.message?.slice(0, 200) ?? 'unknown' });
        }
      });

      // 5. Engagements → Activities
      await this.paginate(client.listEngagements.bind(client), async (hs) => {
        stats.total++;
        try {
          const existing = await this.idMap.findByExternalId('hubspot', hs.id);
          if (existing) { stats.skipped++; return; }

          const cmd = mapHubSpotEngagement(
            hs,
            ownerId,
            (hsId) => contactMap.get(hsId) ?? null,
            (hsId) => dealMap.get(hsId) ?? null,
          );
          if (config.dryRun) { stats.imported++; return; }

          const handler = new CreateActivityHandler(this.activityRepo);
          const result = await handler.execute(cmd);
          const crmId = result.activityId as string;

          await this.idMap.save('hubspot', hs.id, 'activity', crmId);
          stats.imported++;
        } catch (e: any) {
          stats.failed++;
          errors.push({ externalId: hs.id, message: e.message?.slice(0, 200) ?? 'unknown' });
        }
      });

      await this.importLog.complete(logId, 'completed', stats, errors);
    } catch (e: any) {
      await this.importLog.complete(logId, 'failed', stats, [
        ...errors,
        { externalId: '_global', message: e.message?.slice(0, 300) ?? 'unknown' },
      ]);
    }

    return logId;
  }

  /**
   * Generic paginator — iterates through all pages, calling `process` for each record.
   * Stops after MAX_RECORDS to prevent runaway imports.
   */
  private async paginate<T>(
    listFn: (after?: string) => Promise<{ results: T[]; paging?: { next?: { after: string } } }>,
    process: (item: T) => Promise<void>,
  ): Promise<void> {
    let after: string | undefined;
    let count = 0;

    do {
      const page = await listFn(after);
      for (const item of page.results) {
        if (count >= MAX_RECORDS) return;
        await process(item);
        count++;
      }
      after = page.paging?.next?.after;
    } while (after);
  }
}
