import type { ConversationId } from '@meteotrack/shared-kernel';
import type { ConversationRepository, MessageRepository } from '../../domain/ports/driven';
import { ConversationNotFoundError } from '../../domain/errors';

export interface GetConversationQuery {
  conversationId: string;
  messageLimit?: number;
}

export interface MessageQueryDto {
  id: string;
  conversationId: string;
  direction: string;
  channel: string;
  body: string;
  mediaUrl: string | null;
  status: string;
  senderType: string;
  senderId: string | null;
  sentAt: unknown;
  deliveredAt: unknown;
  readAt: unknown;
  createdAt: unknown;
}

export interface GetConversationResult {
  conversation: {
    id: string;
    contactId: string;
    contactName: string;
    contactPhone: string;
    channel: string;
    status: string;
    lastMessageAt: unknown;
    lastMessagePreview: string | null;
    unreadCount: number;
    assignedTo: string | null;
    tags: string[];
    createdAt: unknown;
    updatedAt: unknown;
  };
  messages: MessageQueryDto[];
}

export class GetConversationHandler {
  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly messageRepo: MessageRepository,
  ) {}

  async execute(query: GetConversationQuery): Promise<GetConversationResult> {
    const conversation = await this.conversationRepo.findById(
      query.conversationId as unknown as ConversationId,
    );
    if (!conversation) {
      throw new ConversationNotFoundError(query.conversationId);
    }

    const messages = await this.messageRepo.listByConversation(
      conversation.id,
      query.messageLimit ?? 50,
      0,
    );

    return {
      conversation: {
        id: conversation.id as string,
        contactId: conversation.contactId as string,
        contactName: conversation.contactName,
        contactPhone: conversation.contactPhone,
        channel: conversation.channel,
        status: conversation.status,
        lastMessageAt: conversation.lastMessageAt,
        lastMessagePreview: conversation.lastMessagePreview,
        unreadCount: conversation.unreadCount,
        assignedTo: conversation.assignedTo as string | null,
        tags: conversation.tags,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
      messages: messages.map((m) => ({
        id: m.id as string,
        conversationId: m.conversationId as string,
        direction: m.direction,
        channel: m.channel,
        body: m.body,
        mediaUrl: m.mediaUrl,
        status: m.status,
        senderType: m.senderType,
        senderId: m.senderId as string | null,
        sentAt: m.sentAt,
        deliveredAt: m.deliveredAt,
        readAt: m.readAt,
        createdAt: m.createdAt,
      })),
    };
  }
}
