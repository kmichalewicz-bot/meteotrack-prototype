import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims } from '@meteotrack/shared';
import { GetTranslationsHandler } from '../../application/queries/GetTranslationsHandler';
import { UpdateTranslationsHandler } from '../../application/commands/UpdateTranslationsHandler';
import { ExportTranslationsHandler } from '../../application/queries/ExportTranslationsHandler';
import { FirestoreTranslationRepository } from '../persistence/FirestoreTranslationRepository';
import { FirestoreConfigAuditLogger } from '../persistence/FirestoreAuditLogger';

function requireStaffPermission(request: CallableRequest, permission: StaffPermission): string {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }
  const claims = extractClaims(request.auth);
  const result = checkStaffPermission(claims, permission);
  if (!result.ok) {
    throw new HttpsError('permission-denied', result.reason);
  }
  return request.auth.uid;
}

const repo = new FirestoreTranslationRepository();
const auditLogger = new FirestoreConfigAuditLogger();

export const getTranslations = onCall({ region: 'europe-west1' }, async (request) => {
  requireStaffPermission(request, 'config.i18n.read');
  const { locale } = request.data as { locale?: string };
  if (!locale || typeof locale !== 'string') {
    throw new HttpsError('invalid-argument', 'locale is required');
  }
  const handler = new GetTranslationsHandler(repo);
  const result = await handler.execute(locale);
  return result;
});

export const updateTranslations = onCall({ region: 'europe-west1' }, async (request) => {
  const uid = requireStaffPermission(request, 'config.i18n.write');
  const { locale, translations } = request.data as { locale?: string; translations?: Record<string, string> };
  if (!locale || typeof locale !== 'string') throw new HttpsError('invalid-argument', 'locale is required');
  if (!translations || typeof translations !== 'object') throw new HttpsError('invalid-argument', 'translations must be an object');

  const ipAddress = request.rawRequest.ip ?? request.rawRequest.headers['x-forwarded-for']?.toString() ?? 'unknown';
  const userAgent = request.rawRequest.headers['user-agent'] ?? 'unknown';

  const handler = new UpdateTranslationsHandler(repo, auditLogger);
  const result = await handler.execute({ uid, locale, translations, ipAddress, userAgent });
  return { updated_keys: result.updatedKeys, coverage: result.coverage };
});

export const exportTranslations = onCall({ region: 'europe-west1' }, async (request) => {
  requireStaffPermission(request, 'config.i18n.read');
  const { locale } = request.data as { locale?: string };
  if (!locale || typeof locale !== 'string') throw new HttpsError('invalid-argument', 'locale is required');

  try {
    const handler = new ExportTranslationsHandler(repo);
    return await handler.execute(locale);
  } catch {
    throw new HttpsError('not-found', `No translations found for locale: ${locale}`);
  }
});
