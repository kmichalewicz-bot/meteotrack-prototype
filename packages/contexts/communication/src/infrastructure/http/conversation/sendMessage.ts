import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';
import { HttpAdapter } from '../HttpAdapter';
import { ConversationHandlersFactory } from '../../../composition/conversation-handlers';
import { createFunction } from '../helpers';

export const sendMessage = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      conversationId: string;
      body: string;
      mediaUrl?: string;
    };

    return HttpAdapter.executeCommand(
      request,
      (container) => new ConversationHandlersFactory(container).sendMessageHandler(),
      async (handler, _data, uid) => {
        const result = await handler.execute({
          conversationId: input.conversationId,
          body: input.body,
          mediaUrl: input.mediaUrl,
          senderId: createUserId(uid),
        });
        return { messageId: result.messageId as string };
      },
    );
  },
);
