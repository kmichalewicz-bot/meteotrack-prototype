import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { ConversationHandlersFactory } from '../../../composition/conversation-handlers';
import { createFunction } from '../helpers';

export const archiveConversation = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as { conversationId: string };

    return HttpAdapter.executeCommand(
      request,
      (container) => new ConversationHandlersFactory(container).archiveConversationHandler(),
      async (handler) => {
        await handler.execute({ conversationId: input.conversationId });
        return { success: true };
      },
    );
  },
);
