import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const updateAgentStatus = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as { status: 'available' | 'away' | 'offline' };

    return HttpAdapter.executeCommand(
      request,
      (container) => new CallHandlersFactory(container).updateAgentStatusHandler(),
      async (handler, _data, uid) => {
        await handler.execute({
          agentId: uid,
          status: input.status,
        });
        return { success: true };
      },
    );
  },
);
