import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId } from '@meteotrack/shared-kernel';
import { ImportFieldsFromGmlHandler } from '../../application/commands/ImportFieldsFromGmlHandler';
import { ParseGmlFileHandler } from '../../application/queries/ParseGmlFileHandler';
import { FreemiumGuard } from '../../application/FreemiumGuard';
import { FirestoreFieldRepository } from '../persistence/FirestoreFieldRepository';
import { FirestoreFarmRepository } from '../persistence/FirestoreFarmRepository';
import { FirestoreCadastralParcelRepository } from '../persistence/FirestoreCadastralParcelRepository';
import { FirestoreCropRotationRepository } from '../persistence/FirestoreCropRotationRepository';
import { FirestoreBoundaryRevisionRepository } from '../persistence/FirestoreBoundaryRevisionRepository';
import { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';

/**
 * importFieldsFromGml – callable Cloud Function
 *
 * Accepts a GML file (as a string) and creates fields + cadastral parcels.
 * Auto-detects GML type (dzialkiReferencyjne / uprawy).
 * Resolves farm by producer code in filename or targetFarmId.
 *
 * Request data:
 *   gmlContent: string   – raw XML content
 *   filename?: string     – original filename for metadata extraction
 *   targetFarmId?: string – optional farm override
 */
export const importFieldsFromGml = onCall(
  { region: 'europe-west1', memory: '512MiB', timeoutSeconds: 120 },
  async (request: CallableRequest) => {
    const uid = requireAuth(request);
    const accountId = resolveAccountId(request);
    const db = getDb();

    const data = request.data as {
      gmlContent?: string;
      filename?: string;
      targetFarmId?: string;
    };

    if (!data.gmlContent || typeof data.gmlContent !== 'string') {
      throw new (await import('firebase-functions/v2/https')).HttpsError(
        'invalid-argument',
        'gmlContent (string) is required',
      );
    }

    if (data.targetFarmId) {
      requireFarmPermission(request, data.targetFarmId, 'farm.field.import');
    }

    const fieldRepo = new FirestoreFieldRepository(db, accountId);
    const farmRepo = new FirestoreFarmRepository(db, accountId);
    const cadastralParcelRepo = new FirestoreCadastralParcelRepository(db, accountId);
    const cropRotationRepo = new FirestoreCropRotationRepository(db, accountId);
    const boundaryRevisionRepo = new FirestoreBoundaryRevisionRepository(db, accountId);
    const eventPublisher = new FirestoreEventPublisher(db);
    const freemiumGuard = new FreemiumGuard(fieldRepo);

    const handler = new ImportFieldsFromGmlHandler(
      fieldRepo,
      farmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      freemiumGuard,
    );

    try {
      const result = await handler.execute({
        gmlContent: data.gmlContent,
        filename: data.filename,
        accountId,
        userId: uid,
        targetFarmId: data.targetFarmId
          ? createFarmId(data.targetFarmId)
          : undefined,
      });

      return result;
    } catch (err) {
      mapDomainError(err);
    }
  },
);

/**
 * parseGmlFile – callable Cloud Function
 *
 * Parse GML file and return structured field data WITHOUT creating fields in database.
 * Used for pre-filling the manual field creation form.
 *
 * Request data:
 *   gmlContent: string   – raw XML content
 *   filename?: string    – original filename for metadata extraction
 *
 * Response:
 *   fields: ParsedGmlField[] – array of field data ready for form pre-filling
 *   kodProducenta?: string   – producer code if available
 *   gmlType: GmlType         – detected GML type
 *   warnings: string[]       – parsing warnings
 */
export const parseGmlFile = onCall(
  { region: 'europe-west1', memory: '256MiB', timeoutSeconds: 30 },
  async (request: CallableRequest) => {
    requireAuth(request);

    const data = request.data as {
      gmlContent?: string;
      filename?: string;
    };

    if (!data.gmlContent || typeof data.gmlContent !== 'string') {
      throw new (await import('firebase-functions/v2/https')).HttpsError(
        'invalid-argument',
        'gmlContent (string) is required',
      );
    }

    const handler = new ParseGmlFileHandler();

    try {
      const result = await handler.execute({
        gmlContent: data.gmlContent,
        filename: data.filename,
      });

      return result;
    } catch (err) {
      mapDomainError(err);
    }
  },
);
