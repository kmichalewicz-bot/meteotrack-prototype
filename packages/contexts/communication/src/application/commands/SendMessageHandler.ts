import { createMessageId } from '@meteotrack/shared-kernel';
import type { ConversationId, MessageId, UserId } from '@meteotrack/shared-kernel';
import { Message } from '../../domain/entities/Message';
import type {
  ConversationRepository,
  MessageRepository,
  MessagingGateway,
} from '../../domain/ports/driven';
import type { Channel } from '../../domain/value-objects';
import { ConversationNotFoundError, ConversationClosedError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface SendMessageCommand {
  conversationId: string;
  body: string;
  mediaUrl?: string | null;
  senderId: UserId;
}

export interface SendMessageResult {
  messageId: MessageId;
}

export class SendMessageHandler {
  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly messageRepo: MessageRepository,
    private readonly messagingGateway: MessagingGateway,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: SendMessageCommand): Promise<SendMessageResult> {
    const conversation = await this.conversationRepo.findById(cmd.conversationId as unknown as ConversationId);
    if (!conversation) {
      throw new ConversationNotFoundError(cmd.conversationId);
    }
    if (conversation.status === 'closed') {
      throw new ConversationClosedError(cmd.conversationId);
    }

    const messageId = createMessageId(crypto.randomUUID());

    const message = Message.createOutbound({
      id: messageId,
      conversationId: conversation.id,
      channel: conversation.channel,
      body: cmd.body,
      mediaUrl: cmd.mediaUrl,
      senderId: cmd.senderId,
    });

    // Send via gateway
    const result = await this.messagingGateway.send({
      to: conversation.contactPhone,
      channel: conversation.channel,
      body: cmd.body,
      mediaUrl: cmd.mediaUrl,
    });

    if (result.success) {
      message.markSent(result.externalMessageId);
    } else {
      message.markFailed();
    }

    // Update conversation with last message preview
    conversation.recordOutboundMessage(cmd.body);

    await this.messageRepo.save(message);
    await this.conversationRepo.save(conversation);
    await this.eventPublisher.publishMany(message.clearDomainEvents());

    return { messageId };
  }
}
