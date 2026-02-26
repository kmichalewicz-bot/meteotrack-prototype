import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { ConversationHandlersFactory } from '../../../composition/conversation-handlers';
import { createFunction } from '../helpers';

export const listConversations = createFunction(
  async (request: CallableRequest) => {
    const input = (request.data ?? {}) as {
      assignedTo?: string;
      channel?: string;
      status?: string;
      search?: string;
      limit?: number;
      offset?: number;
    };

    return HttpAdapter.executeQuery(
      request,
      (container) => new ConversationHandlersFactory(container).listConversationsHandler(),
      async (handler) => {
        return handler.execute({
          assignedTo: input.assignedTo,
          channel: input.channel as 'whatsapp' | 'sms' | 'email' | undefined,
          status: input.status as 'active' | 'archived' | 'closed' | undefined,
          search: input.search,
          limit: input.limit,
          offset: input.offset,
        });
      },
    );
  },
);
