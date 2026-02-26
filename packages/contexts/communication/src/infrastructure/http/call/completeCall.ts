import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { CallHandlersFactory } from '../../../composition/call-handlers';
import { createFunction } from '../helpers';

export const completeCall = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      callSessionId: string;
      durationSeconds: number;
      recordingUrl?: string;
    };

    return HttpAdapter.executeCommand(
      request,
      (container) => new CallHandlersFactory(container).completeCallHandler(),
      async (handler) => {
        await handler.execute({
          callSessionId: input.callSessionId,
          durationSeconds: input.durationSeconds,
          recordingUrl: input.recordingUrl,
        });
        return { success: true };
      },
    );
  },
);
