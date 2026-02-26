import { createContactId, createUserId } from '@meteotrack/shared-kernel';
import type { CallSessionRepository } from '../../domain/ports/driven';
import type { CallSession } from '../../domain/entities/CallSession';

export interface ListCallSessionsQuery {
  contactId?: string | null;
  agentId?: string | null;
  limit?: number;
  offset?: number;
}

export interface CallSessionQueryDto {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  direction: string;
  status: string;
  durationSeconds: number | null;
  recordingUrl: string | null;
  transcriptText: string | null;
  sentimentScore: number | null;
  sentimentLabel: string | null;
  aiCoachingNotes: string | null;
  assignedTo: string;
  vonageSessionId: string | null;
  startedAt: unknown;
  endedAt: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ListCallSessionsResult {
  sessions: CallSessionQueryDto[];
  total: number;
}

function toDto(s: CallSession): CallSessionQueryDto {
  return {
    id: s.id as string,
    contactId: s.contactId as string,
    contactName: s.contactName,
    contactPhone: s.contactPhone,
    direction: s.direction,
    status: s.status,
    durationSeconds: s.durationSeconds,
    recordingUrl: s.recordingUrl,
    transcriptText: s.transcriptText,
    sentimentScore: s.sentimentScore,
    sentimentLabel: s.sentimentLabel,
    aiCoachingNotes: s.aiCoachingNotes,
    assignedTo: s.assignedTo as string,
    vonageSessionId: s.vonageSessionId,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export class ListCallSessionsHandler {
  constructor(private readonly callSessionRepo: CallSessionRepository) {}

  async execute(query: ListCallSessionsQuery): Promise<ListCallSessionsResult> {
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;

    if (query.contactId) {
      const sessions = await this.callSessionRepo.listByContact(
        createContactId(query.contactId), limit, offset,
      );
      return { sessions: sessions.map(toDto), total: sessions.length };
    }

    if (query.agentId) {
      const sessions = await this.callSessionRepo.listByAgent(
        createUserId(query.agentId), limit, offset,
      );
      return { sessions: sessions.map(toDto), total: sessions.length };
    }

    const result = await this.callSessionRepo.listRecent(limit, offset);
    return { sessions: result.sessions.map(toDto), total: result.total };
  }
}
