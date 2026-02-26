import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const listCallSessions = createFunction(
  async (request: CallableRequest) => {
    const input = (request.data ?? {}) as {
      contactId?: string;
      agentId?: string;
      limit?: number;
      offset?: number;
    };

    return HttpAdapter.executeQuery(
      request,
      (container) => new CallHandlersFactory(container).listCallSessionsHandler(),
      async (handler) => {
        return handler.execute({
          contactId: input.contactId,
          agentId: input.agentId,
          limit: input.limit,
          offset: input.offset,
        });
      },
    );
  },
);
