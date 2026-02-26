import { onCall, HttpsError } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import type { StaffPermission } from '@meteotrack/shared';
import { checkStaffPermission, extractClaims } from '@meteotrack/shared';
import { GetFormSchemaHandler } from '../../application/queries/GetFormSchemaHandler';
import { UpdateFormSchemaHandler } from '../../application/commands/UpdateFormSchemaHandler';
import { RollbackFormSchemaHandler } from '../../application/commands/RollbackFormSchemaHandler';
import { FirestoreFormSchemaRepository } from '../persistence/FirestoreFormSchemaRepository';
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

const repo = new FirestoreFormSchemaRepository();
const auditLogger = new FirestoreConfigAuditLogger();

export const getFormSchema = onCall({ region: 'europe-west1' }, async (request) => {
  requireStaffPermission(request, 'config.forms.read');
  const { form_id } = request.data as { form_id?: string };
  if (!form_id || typeof form_id !== 'string') {
    throw new HttpsError('invalid-argument', 'form_id is required');
  }
  const handler = new GetFormSchemaHandler(repo);
  return await handler.execute(form_id);
});

export const updateFormSchema = onCall({ region: 'europe-west1' }, async (request) => {
  const uid = requireStaffPermission(request, 'config.forms.write');
  const { form_id, schema, change_summary } = request.data as {
    form_id?: string; schema?: unknown; change_summary?: string;
  };
  if (!form_id || typeof form_id !== 'string') {
    throw new HttpsError('invalid-argument', 'form_id is required');
  }
  if (!schema) throw new HttpsError('invalid-argument', 'schema is required');

  const ipAddress = request.rawRequest.ip ?? request.rawRequest.headers['x-forwarded-for']?.toString() ?? 'unknown';
  const userAgent = request.rawRequest.headers['user-agent'] ?? 'unknown';

  const handler = new UpdateFormSchemaHandler(repo, auditLogger);
  return await handler.execute({
    uid, formId: form_id, schema: schema as Record<string, unknown>,
    changeSummary: change_summary, ipAddress, userAgent,
  });
});

export const rollbackFormSchema = onCall({ region: 'europe-west1' }, async (request) => {
  const uid = requireStaffPermission(request, 'config.forms.write');
  const { form_id, target_version } = request.data as { form_id?: string; target_version?: number };
  if (!form_id || typeof form_id !== 'string') {
    throw new HttpsError('invalid-argument', 'form_id is required');
  }
  if (typeof target_version !== 'number' || target_version < 1) {
    throw new HttpsError('invalid-argument', 'target_version must be a positive number');
  }

  const ipAddress = request.rawRequest.ip ?? request.rawRequest.headers['x-forwarded-for']?.toString() ?? 'unknown';
  const userAgent = request.rawRequest.headers['user-agent'] ?? 'unknown';

  const handler = new RollbackFormSchemaHandler(repo, auditLogger);
  return await handler.execute({ uid, formId: form_id, targetVersion: target_version, ipAddress, userAgent });
});
