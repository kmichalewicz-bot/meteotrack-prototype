import type { CallableRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

const listQuoteViewsSchema = z.object({
  quoteId: z.string().min(1),
});

interface QuoteViewDto {
  id: string;
  quoteId: string;
  viewedAt: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: string | null;
  referrer: string | null;
}

export const listQuoteViews = createFunction(
  async (request: CallableRequest): Promise<{ views: QuoteViewDto[]; total: number }> => {
    const input = listQuoteViewsSchema.parse(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.listQuoteViewsHandler();
      },
      async (handler) => {
        const result = await handler.execute({
          quoteId: input.quoteId,
        });

        return {
          views: result.views.map((v) => ({
            id: v.id,
            quoteId: v.quoteId as string,
            viewedAt: v.viewedAt,
            ipAddress: v.ipAddress,
            userAgent: v.userAgent,
            deviceType: v.deviceType,
            referrer: v.referrer,
          })),
          total: result.total,
        };
      },
    );
  },
);
