import type { CallableRequest } from 'firebase-functions/v2/https';
import { onCall } from 'firebase-functions/v2/https';
import { requireStaffCrm, getDb, mapCrmError } from '../helpers';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import { validateImportSmsApi } from './validators/importValidator';
import { SmsApiImportOrchestrator } from '../../import/smsapi/SmsApiImportOrchestrator';
import type { ImportResponseDto } from './dtos/ImportDto';
import type { ActivityRepository, ContactRepository } from '../../../domain/ports/driven';
import type { ImportIdMapRepository } from '../../import/ImportIdMapRepository';
import type { ImportLogRepository } from '../../import/ImportLogRepository';

export const importFromSmsApi = onCall(
  { region: 'europe-west1', timeoutSeconds: 540 },
  async (request: CallableRequest): Promise<ImportResponseDto> => {
    try {
      const uid = requireStaffCrm(request) as string;
      const input = validateImportSmsApi(request.data);

      const db = getDb();
      const container = createRequestContainer(db);

      const orchestrator = new SmsApiImportOrchestrator(
        container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
        container.resolve<ContactRepository>(TOKENS.ContactRepository),
        container.resolve<ImportIdMapRepository>(TOKENS.ImportIdMapRepository),
        container.resolve<ImportLogRepository>(TOKENS.ImportLogRepository),
        db,
      );

      const importLogId = await orchestrator.run({
        apiToken: input.apiToken,
        dateFrom: input.dateFrom,
        dateTo: input.dateTo,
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
