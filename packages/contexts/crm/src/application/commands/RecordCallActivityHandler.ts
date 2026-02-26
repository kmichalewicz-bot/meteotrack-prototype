import {
  createActivityId,
  createContactId,
  createUserId,
} from '@meteotrack/shared-kernel';
import type { ConversationId } from '@meteotrack/shared-kernel';
import { Activity } from '../../domain/entities/Activity';
import type { ActivityRepository, ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

export interface RecordCallActivityCommand {
  callSessionId: string;
  contactId: string;
  direction: 'inbound' | 'outbound';
  durationSeconds: number;
  recordingUrl: string | null;
  assignedTo: string;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export class RecordCallActivityHandler {
  constructor(
    private readonly activityRepo: ActivityRepository,
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: RecordCallActivityCommand): Promise<void> {
    const contactId = createContactId(cmd.contactId);
    const agentId = createUserId(cmd.assignedTo);
    const activityId = createActivityId(crypto.randomUUID());

    const activity = Activity.create({
      id: activityId,
      type: 'voice_call',
      subject: `Rozmowa telefoniczna — ${cmd.direction === 'inbound' ? 'przychodzaca' : 'wychodzaca'}`,
      body: '',
      contactId,
      callDuration: cmd.durationSeconds,
      callDirection: cmd.direction,
      recordingUrl: cmd.recordingUrl,
      conversationId: cmd.callSessionId as unknown as ConversationId,
      channelType: 'phone',
      createdBy: agentId,
      assignedTo: agentId,
      source: 'system',
    });

    await this.activityRepo.save(activity);
    await this.eventPublisher.publishMany(activity.clearDomainEvents());

    // Update Contact communication stats
    const contact = await this.contactRepo.findById(contactId);
    if (contact) {
      contact.updateCommunicationStats({
        callDurationSeconds: cmd.durationSeconds,
        interactionType: 'voice_call',
      });
      await this.contactRepo.save(contact);
    }
  }
}
