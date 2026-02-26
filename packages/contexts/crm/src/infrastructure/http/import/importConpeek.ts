import type { CallableRequest } from 'firebase-functions/v2/https';
import { onCall } from 'firebase-functions/v2/https';
import { requireStaffCrm, getDb, mapCrmError } from '../helpers';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import { validateImportConpeek } from './validators/importValidator';
import { ConpeekImportOrchestrator } from '../../import/conpeek/ConpeekImportOrchestrator';
import type { ImportResponseDto } from './dtos/ImportDto';
import type { ActivityRepository, LeadRepository, ContactRepository } from '../../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../messaging/FirestoreEventPublisher';
import type { ImportIdMapRepository } from '../../import/ImportIdMapRepository';
import type { ImportLogRepository } from '../../import/ImportLogRepository';

export const importFromConpeek = onCall(
  { region: 'europe-west1', timeoutSeconds: 540 },
  async (request: CallableRequest): Promise<ImportResponseDto> => {
    try {
      const uid = requireStaffCrm(request) as string;
      const input = validateImportConpeek(request.data);

      const db = getDb();
      const container = createRequestContainer(db);

      const orchestrator = new ConpeekImportOrchestrator(
        container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
        container.resolve<LeadRepository>(TOKENS.LeadRepository),
        container.resolve<ContactRepository>(TOKENS.ContactRepository),
        container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
        container.resolve<ImportIdMapRepository>(TOKENS.ImportIdMapRepository),
        container.resolve<ImportLogRepository>(TOKENS.ImportLogRepository),
        db,
      );

      const importLogId = await orchestrator.run({
        csvContent: input.csvContent,
        importType: input.importType,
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
