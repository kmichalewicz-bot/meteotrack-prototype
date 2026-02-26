import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const initiateCall = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      contactId: string;
      contactName: string;
      contactPhone: string;
      callerPhone?: string;
    };

    return HttpAdapter.executeCommand(
      request,
      (container) => new CallHandlersFactory(container).initiateCallHandler(),
      async (handler, _data, uid) => {
        const result = await handler.execute({
          contactId: input.contactId,
          contactName: input.contactName,
          contactPhone: input.contactPhone,
          callbackBaseUrl: 'https://europe-west1-meteotrack-master.cloudfunctions.net',
          agentId: uid,
        });
        return { callSessionId: result.callSessionId as string };
      },
    );
  },
);
