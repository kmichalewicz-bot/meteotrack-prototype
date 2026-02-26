import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { ConversationHandlersFactory } from '../../../composition/conversation-handlers';
import { createFunction } from '../helpers';

export const getConversation = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      conversationId: string;
      messageLimit?: number;
    };

    return HttpAdapter.executeQuery(
      request,
      (container) => new ConversationHandlersFactory(container).getConversationHandler(),
      async (handler) => {
        return handler.execute({
          conversationId: input.conversationId,
          messageLimit: input.messageLimit,
        });
      },
    );
  },
);
