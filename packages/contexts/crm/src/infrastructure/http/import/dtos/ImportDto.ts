import type { ImportLogDoc } from '../../../import/types';

export interface ImportHubSpotRequestDto {
  apiKey: string;
  pipelineId: string;
  defaultStageId: string;
  defaultOwnerId: string;
  dryRun?: boolean;
}

export interface ImportConpeekRequestDto {
  csvContent?: string;
  apiKey?: string;
  importType: 'calls' | 'sms' | 'campaigns';
  defaultOwnerId: string;
  dryRun?: boolean;
}

export interface ImportSmsApiRequestDto {
  apiToken: string;
  dateFrom?: string;
  dateTo?: string;
  defaultOwnerId: string;
  dryRun?: boolean;
}

export interface ImportResponseDto {
  importLogId: string;
}

export interface ImportStatusResponseDto {
  id: string;
  source: string;
  status: string;
  dryRun: boolean;
  stats: {
    total: number;
    imported: number;
    skipped: number;
    failed: number;
  };
  errors: Array<{ externalId: string; message: string }>;
  startedAt: { seconds: number; nanoseconds: number };
  completedAt: { seconds: number; nanoseconds: number } | null;
}

export interface ImportLogsListResponseDto {
  logs: ImportStatusResponseDto[];
}

export function toImportStatusDto(
  log: ImportLogDoc & { id: string },
): ImportStatusResponseDto {
  return {
    id: log.id,
    source: log.source,
    status: log.status,
    dryRun: log.dryRun,
    stats: log.stats,
    errors: log.errors,
    startedAt: log.startedAt,
    completedAt: log.completedAt,
  };
}
