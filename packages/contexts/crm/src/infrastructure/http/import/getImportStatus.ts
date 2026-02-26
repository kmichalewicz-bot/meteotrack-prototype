import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { requireStaffCrm, getDb, mapCrmError, createFunction } from '../helpers';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import { validateGetImportStatus } from './validators/importValidator';
import { toImportStatusDto } from './dtos/ImportDto';
import type { ImportStatusResponseDto } from './dtos/ImportDto';
import type { ImportLogRepository } from '../../import/ImportLogRepository';

export const getImportStatus = createFunction(
  async (request: CallableRequest): Promise<ImportStatusResponseDto> => {
    try {
      requireStaffCrm(request);
      const input = validateGetImportStatus(request.data);

      const db = getDb();
      const container = createRequestContainer(db);
      const logRepo = container.resolve<ImportLogRepository>(TOKENS.ImportLogRepository);

      const log = await logRepo.findById(input.importLogId);
      if (!log) {
        throw new HttpsError('not-found', `Import log ${input.importLogId} not found`);
      }

      return toImportStatusDto(log);
    } catch (err) {
      mapCrmError(err);
    }
  },
);
