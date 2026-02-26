import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import type { LeadQueryDto } from '../../../application/queries/ListLeadsHandler';

export const getLead = createFunction(
  async (request: CallableRequest): Promise<LeadQueryDto> => {
    const leadId = (request.data as any)?.leadId;
    if (!leadId || typeof leadId !== 'string') {
      throw new HttpsError('invalid-argument', 'leadId is required');
    }

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.getLeadHandler();
      },
      async (handler) => {
        return handler.execute({ leadId });
      },
    );
  },
);
