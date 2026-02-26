import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';

export const qualifyLead = createFunction(
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const leadId = (request.data as any)?.leadId;
    if (!leadId || typeof leadId !== 'string') {
      throw new HttpsError('invalid-argument', 'leadId is required');
    }

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.qualifyLeadHandler();
      },
      async (handler) => {
        return handler.execute({ leadId });
      },
    );
  },
);
