import type { ConversationRepository, ConversationSearchFilters } from '../../domain/ports/driven';
import type { Channel, ConversationStatus } from '../../domain/value-objects';

export interface ListConversationsQuery {
  assignedTo?: string | null;
  channel?: Channel | null;
  status?: ConversationStatus | null;
  search?: string | null;
  limit?: number;
  offset?: number;
}

export interface ConversationQueryDto {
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
}

export interface ListConversationsResult {
  conversations: ConversationQueryDto[];
  total: number;
}

export class ListConversationsHandler {
  constructor(private readonly conversationRepo: ConversationRepository) {}

  async execute(query: ListConversationsQuery): Promise<ListConversationsResult> {
    const filters: ConversationSearchFilters = {
      assignedTo: query.assignedTo,
      channel: query.channel,
      status: query.status,
      search: query.search,
    };

    const { conversations, total } = await this.conversationRepo.search(
      filters,
      query.limit ?? 50,
      query.offset ?? 0,
    );

    return {
      conversations: conversations.map((c) => ({
        id: c.id as string,
        contactId: c.contactId as string,
        contactName: c.contactName,
        contactPhone: c.contactPhone,
        channel: c.channel,
        status: c.status,
        lastMessageAt: c.lastMessageAt,
        lastMessagePreview: c.lastMessagePreview,
        unreadCount: c.unreadCount,
        assignedTo: c.assignedTo as string | null,
        tags: c.tags,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
      total,
    };
  }
}
