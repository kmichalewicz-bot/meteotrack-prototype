import type { CallableRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

const reassignQuoteSchema = z.object({
  quoteId: z.string().min(1),
  newOwnerId: z.string().min(1),
});

export const reassignQuote = createFunction(
  async (request: CallableRequest): Promise<{ success: boolean }> => {
    const input = reassignQuoteSchema.parse(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.reassignQuoteHandler();
      },
      async (handler) => {
        await handler.execute({
          quoteId: input.quoteId,
          newOwnerId: input.newOwnerId,
        });

        return { success: true };
      },
    );
  },
);
