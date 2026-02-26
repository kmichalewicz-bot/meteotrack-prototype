import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import { validateUpdateLeadInput } from './validators/leadValidator';

export const updateLead = createFunction(
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const input = validateUpdateLeadInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.updateLeadHandler();
      },
      async (handler) => {
        return handler.execute(input);
      },
    );
  },
);
