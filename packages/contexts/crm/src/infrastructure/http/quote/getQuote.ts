import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

import type { GetQuoteRequestDto, QuoteDto } from './dtos/QuoteQueryDto';
import { validateGetQuoteInput } from './validators/quoteQueryValidator';
import { serializeQuote } from './serializers';

export const getQuote = createFunction(
  async (request: CallableRequest): Promise<QuoteDto> => {
    const input: GetQuoteRequestDto = validateGetQuoteInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.getQuoteHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          quoteId: input.quoteId,
        });

        return serializeQuote(result);
      },
    );
  },
);
