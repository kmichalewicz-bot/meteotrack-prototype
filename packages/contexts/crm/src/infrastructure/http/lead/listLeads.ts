import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import type { ListLeadsResult } from '../../../application/queries/ListLeadsHandler';

export const listLeads = createFunction(
  async (request: CallableRequest): Promise<ListLeadsResult> => {
    const data = request.data as any;

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.listLeadsHandler();
      },
      async (handler) => {
        return handler.execute({
          query: data?.query ?? null,
          status: data?.status,
          source: data?.source,
          assignedTo: data?.assignedTo,
          campaignId: data?.campaignId,
          tags: data?.tags,
          limit: data?.limit,
          offset: data?.offset,
        });
      },
    );
  },
);
