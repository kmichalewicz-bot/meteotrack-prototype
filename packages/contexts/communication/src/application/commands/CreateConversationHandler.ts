import {
  createConversationId,
  createContactId,
  createUserId,
} from '@meteotrack/shared-kernel';
import type { ConversationId, UserId } from '@meteotrack/shared-kernel';
import { Conversation } from '../../domain/entities/Conversation';
import type { ConversationRepository, MessagingGateway } from '../../domain/ports/driven';
import type { Channel } from '../../domain/value-objects';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateConversationCommand {
  contactId: string;
  contactName: string;
  contactPhone: string;
  channel: Channel;
  assignedTo?: string | null;
  tags?: string[];
}

export interface CreateConversationResult {
  conversationId: ConversationId;
}

export class CreateConversationHandler {
  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateConversationCommand): Promise<CreateConversationResult> {
    const contactId = createContactId(cmd.contactId);

    // Check for existing conversation with same contact + channel
    const existing = await this.conversationRepo.findByContactAndChannel(contactId, cmd.channel);
    if (existing && existing.status === 'active') {
      return { conversationId: existing.id };
    }

    const conversationId = createConversationId(crypto.randomUUID());

    const conversation = Conversation.create({
      id: conversationId,
      contactId,
      contactName: cmd.contactName,
      contactPhone: cmd.contactPhone,
      channel: cmd.channel,
      assignedTo: cmd.assignedTo ? createUserId(cmd.assignedTo) : null,
      tags: cmd.tags,
    });

    await this.conversationRepo.save(conversation);
    await this.eventPublisher.publishMany(conversation.clearDomainEvents());

    return { conversationId };
  }
}
