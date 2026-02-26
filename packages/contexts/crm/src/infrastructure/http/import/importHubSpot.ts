import type { CallableRequest } from 'firebase-functions/v2/https';
import { onCall } from 'firebase-functions/v2/https';
import { requireStaffCrm, getDb, mapCrmError } from '../helpers';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import { validateImportHubSpot } from './validators/importValidator';
import { HubSpotImportOrchestrator } from '../../import/hubspot/HubSpotImportOrchestrator';
import type { ImportResponseDto } from './dtos/ImportDto';
import type { ContactRepository, CompanyRepository, DealRepository, ActivityRepository, CrmProductRepository } from '../../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../messaging/FirestoreEventPublisher';
import type { ImportIdMapRepository } from '../../import/ImportIdMapRepository';
import type { ImportLogRepository } from '../../import/ImportLogRepository';

export const importFromHubSpot = onCall(
  { region: 'europe-west1', timeoutSeconds: 540 },
  async (request: CallableRequest): Promise<ImportResponseDto> => {
    try {
      const uid = requireStaffCrm(request) as string;
      const input = validateImportHubSpot(request.data);

      const db = getDb();
      const container = createRequestContainer(db);

      const orchestrator = new HubSpotImportOrchestrator(
        container.resolve<ContactRepository>(TOKENS.ContactRepository),
        container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
        container.resolve<DealRepository>(TOKENS.DealRepository),
        container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
        container.resolve<CrmProductRepository>(TOKENS.ProductRepository),
        container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
        container.resolve<ImportIdMapRepository>(TOKENS.ImportIdMapRepository),
        container.resolve<ImportLogRepository>(TOKENS.ImportLogRepository),
      );

      const importLogId = await orchestrator.run({
        apiKey: input.apiKey,
        pipelineId: input.pipelineId,
        defaultStageId: input.defaultStageId,
        defaultOwnerId: input.defaultOwnerId,
        dryRun: input.dryRun,
        initiatedBy: uid,
      });

      return { importLogId };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
