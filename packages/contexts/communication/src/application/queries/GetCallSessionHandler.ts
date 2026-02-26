import type { CallSessionId } from '@meteotrack/shared-kernel';
import type { CallSessionRepository } from '../../domain/ports/driven';
import { CallSessionNotFoundError } from '../../domain/errors';
import type { CallSessionQueryDto } from './ListCallSessionsHandler';

export interface GetCallSessionQuery {
  callSessionId: string;
}

export class GetCallSessionHandler {
  constructor(private readonly callSessionRepo: CallSessionRepository) {}

  async execute(query: GetCallSessionQuery): Promise<CallSessionQueryDto> {
    const session = await this.callSessionRepo.findById(query.callSessionId as unknown as CallSessionId);
    if (!session) {
      throw new CallSessionNotFoundError(query.callSessionId);
    }

    return {
      id: session.id as string,
      contactId: session.contactId as string,
      contactName: session.contactName,
      contactPhone: session.contactPhone,
      direction: session.direction,
      status: session.status,
      durationSeconds: session.durationSeconds,
      recordingUrl: session.recordingUrl,
      transcriptText: session.transcriptText,
      sentimentScore: session.sentimentScore,
      sentimentLabel: session.sentimentLabel,
      aiCoachingNotes: session.aiCoachingNotes,
      assignedTo: session.assignedTo as string,
      vonageSessionId: session.vonageSessionId,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }
}
