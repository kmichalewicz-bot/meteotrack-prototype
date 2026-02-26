import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import { validateRejectLeadInput } from './validators/leadValidator';

export const rejectLead = createFunction(
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const input = validateRejectLeadInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.rejectLeadHandler();
      },
      async (handler) => {
        return handler.execute({
          leadId: input.leadId,
          reason: input.reason,
        });
      },
    );
  },
);
