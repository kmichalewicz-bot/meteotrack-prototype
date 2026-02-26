import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireStaffCrm, getDb, mapCrmError, createFunction } from '../helpers';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import { validateListImportLogs } from './validators/importValidator';
import { toImportStatusDto } from './dtos/ImportDto';
import type { ImportLogsListResponseDto } from './dtos/ImportDto';
import type { ImportLogRepository } from '../../import/ImportLogRepository';

export const listImportLogs = createFunction(
  async (request: CallableRequest): Promise<ImportLogsListResponseDto> => {
    try {
      requireStaffCrm(request);
      const input = validateListImportLogs(request.data);

      const db = getDb();
      const container = createRequestContainer(db);
      const logRepo = container.resolve<ImportLogRepository>(TOKENS.ImportLogRepository);

      const logs = await logRepo.listRecent(input.limit);

      return { logs: logs.map(toImportStatusDto) };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
