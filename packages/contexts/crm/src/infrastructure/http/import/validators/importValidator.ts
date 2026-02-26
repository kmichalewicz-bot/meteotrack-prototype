import { z } from 'zod';

function parseWithZod<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const msg = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Validation error: ${msg}`);
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// HubSpot
// ---------------------------------------------------------------------------

const ImportHubSpotSchema = z.object({
  apiKey: z.string().min(1),
  pipelineId: z.string().min(1),
  defaultStageId: z.string().min(1),
  defaultOwnerId: z.string().min(1),
  dryRun: z.boolean().optional().default(false),
});

export type ImportHubSpotInput = z.infer<typeof ImportHubSpotSchema>;

export function validateImportHubSpot(data: unknown): ImportHubSpotInput {
  return parseWithZod(ImportHubSpotSchema, data);
}

// ---------------------------------------------------------------------------
// Conpeek
// ---------------------------------------------------------------------------

const ImportConpeekSchema = z.object({
  csvContent: z.string().optional(),
  apiKey: z.string().optional(),
  importType: z.enum(['calls', 'sms', 'campaigns']),
  defaultOwnerId: z.string().min(1),
  dryRun: z.boolean().optional().default(false),
});

export type ImportConpeekInput = z.infer<typeof ImportConpeekSchema>;

export function validateImportConpeek(data: unknown): ImportConpeekInput {
  return parseWithZod(ImportConpeekSchema, data);
}

// ---------------------------------------------------------------------------
// SMSAPI
// ---------------------------------------------------------------------------

const ImportSmsApiSchema = z.object({
  apiToken: z.string().min(1),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  defaultOwnerId: z.string().min(1),
  dryRun: z.boolean().optional().default(false),
});

export type ImportSmsApiInput = z.infer<typeof ImportSmsApiSchema>;

export function validateImportSmsApi(data: unknown): ImportSmsApiInput {
  return parseWithZod(ImportSmsApiSchema, data);
}

// ---------------------------------------------------------------------------
// Get / List import logs
// ---------------------------------------------------------------------------

const GetImportStatusSchema = z.object({
  importLogId: z.string().min(1),
});

export type GetImportStatusInput = z.infer<typeof GetImportStatusSchema>;

export function validateGetImportStatus(data: unknown): GetImportStatusInput {
  return parseWithZod(GetImportStatusSchema, data);
}

const ListImportLogsSchema = z.object({
  limit: z.number().int().min(1).max(100).optional().default(20),
});

export type ListImportLogsInput = z.infer<typeof ListImportLogsSchema>;

export function validateListImportLogs(data: unknown): ListImportLogsInput {
  return parseWithZod(ListImportLogsSchema, data);
}
