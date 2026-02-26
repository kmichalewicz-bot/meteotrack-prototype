import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const listAgentStatuses = createFunction(
  async (request: CallableRequest) => {
    return HttpAdapter.executeQuery(
      request,
      (container) => new CallHandlersFactory(container).listAgentStatusesHandler(),
      async (handler) => {
        return handler.execute();
      },
    );
  },
);
