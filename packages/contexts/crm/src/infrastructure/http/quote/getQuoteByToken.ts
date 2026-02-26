import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

import type {
  GetQuoteByTokenRequestDto,
  QuotePublicDto,
} from './dtos/QuoteQueryDto';
import { validateGetQuoteByTokenInput } from './validators/quoteQueryValidator';
import { serializeQuotePublic } from './serializers';

// PUBLIC endpoint (no auth required)
export const getQuoteByToken = createFunction(
  async (request: CallableRequest): Promise<QuotePublicDto> => {
    const input: GetQuoteByTokenRequestDto = validateGetQuoteByTokenInput(request.data);

    return HttpAdapter.execute(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.getQuoteByTokenHandler();
      },
      async (handler) => {
        const ua = request.rawRequest?.headers?.['user-agent'] ?? undefined;
        const ip = request.rawRequest?.ip ?? undefined;
        const referrer = request.rawRequest?.headers?.referer ?? undefined;

        const result = await handler.execute({
          token: input.token,
          ipAddress: ip,
          userAgent: ua,
          referrer,
        });

        // Return public view (no cost/margin data)
        return serializeQuotePublic(result);
      },
      { requireAuth: false }, // PUBLIC endpoint
    );
  },
);
