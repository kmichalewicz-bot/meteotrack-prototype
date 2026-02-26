import { createConversationId } from '@meteotrack/shared-kernel';
import type { ActivityRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

export interface UpdateActivityTranscriptCommand {
  callSessionId: string;
  transcriptText: string;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export class UpdateActivityTranscriptHandler {
  constructor(
    private readonly activityRepo: ActivityRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateActivityTranscriptCommand): Promise<void> {
    const conversationId = createConversationId(cmd.callSessionId);
    const activity = await this.activityRepo.findByConversationId(conversationId);

    if (!activity) {
      console.warn('[UpdateActivityTranscriptHandler] Activity not found for callSessionId:', cmd.callSessionId);
      return;
    }

    activity.updateTranscript(cmd.transcriptText);
    await this.activityRepo.save(activity);
    await this.eventPublisher.publishMany(activity.clearDomainEvents());
  }
}
