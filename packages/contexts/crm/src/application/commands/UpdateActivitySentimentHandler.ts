import { createConversationId, createContactId } from '@meteotrack/shared-kernel';
import type { SentimentLabel } from '../../domain/entities/Activity';
import type { ActivityRepository, ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

export interface UpdateActivitySentimentCommand {
  callSessionId: string;
  contactId: string;
  sentimentScore: number;
  sentimentLabel: string;
  aiCoachingNotes: string | null;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export class UpdateActivitySentimentHandler {
  constructor(
    private readonly activityRepo: ActivityRepository,
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateActivitySentimentCommand): Promise<void> {
    // Update Activity sentiment
    const conversationId = createConversationId(cmd.callSessionId);
    const activity = await this.activityRepo.findByConversationId(conversationId);

    if (activity) {
      activity.updateSentiment({
        sentimentScore: cmd.sentimentScore,
        sentimentLabel: cmd.sentimentLabel as SentimentLabel,
        aiCoachingNotes: cmd.aiCoachingNotes,
      });
      await this.activityRepo.save(activity);
      await this.eventPublisher.publishMany(activity.clearDomainEvents());
    }

    // Update Contact average sentiment
    const contact = await this.contactRepo.findById(createContactId(cmd.contactId));
    if (contact) {
      contact.updateAverageSentiment(cmd.sentimentScore);
      await this.contactRepo.save(contact);
    }
  }
}
