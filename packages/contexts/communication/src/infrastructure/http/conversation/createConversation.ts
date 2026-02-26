import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { ConversationHandlersFactory } from '../../../composition/conversation-handlers';
import { createFunction } from '../helpers';

export const createConversation = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      contactId: string;
      contactName: string;
      contactPhone: string;
      channel: string;
      assignedTo?: string;
      tags?: string[];
    };

    return HttpAdapter.executeCommand(
      request,
      (container) => new ConversationHandlersFactory(container).createConversationHandler(),
      async (handler, _data, uid) => {
        const result = await handler.execute({
          contactId: input.contactId,
          contactName: input.contactName,
          contactPhone: input.contactPhone,
          channel: input.channel as 'whatsapp' | 'sms' | 'email',
          assignedTo: input.assignedTo ?? uid,
          tags: input.tags,
        });
        return { conversationId: result.conversationId as string };
      },
    );
  },
);
