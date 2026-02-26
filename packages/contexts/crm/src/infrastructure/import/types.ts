/**
 * Shared types for the CRM import pipeline.
 *
 * These types support one-time migration and delta sync from
 * external systems (HubSpot, Conpeek, SMSAPI) into existing CRM entities.
 */

export type ImportSource = 'hubspot' | 'conpeek' | 'smsapi';

export type ImportEntityType =
  | 'contact'
  | 'company'
  | 'deal'
  | 'activity'
  | 'lead'
  | 'product';

export type ImportStatus = 'running' | 'completed' | 'failed';

// ---------------------------------------------------------------------------
// Import ID Map — dedup: source + externalId → crmId
// ---------------------------------------------------------------------------

export interface ImportIdMapDoc {
  source: ImportSource;
  externalId: string;
  entityType: ImportEntityType;
  crmId: string;
  importedAt: { seconds: number; nanoseconds: number };
  lastSyncAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Import Log — history of import runs
// ---------------------------------------------------------------------------

export interface ImportStats {
  total: number;
  imported: number;
  skipped: number;
  failed: number;
}

export interface ImportErrorEntry {
  externalId: string;
  message: string;
}

export interface ImportLogDoc {
  source: ImportSource;
  startedAt: { seconds: number; nanoseconds: number };
  completedAt: { seconds: number; nanoseconds: number } | null;
  status: ImportStatus;
  initiatedBy: string;
  dryRun: boolean;
  stats: ImportStats;
  errors: ImportErrorEntry[];
}
