import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const getCallSession = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as { callSessionId: string };

    return HttpAdapter.executeQuery(
      request,
      (container) => new CallHandlersFactory(container).getCallSessionHandler(),
      async (handler) => {
        return handler.execute({ callSessionId: input.callSessionId });
      },
    );
  },
);
