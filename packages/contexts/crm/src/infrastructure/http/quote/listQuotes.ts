import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

import type {
  ListQuotesRequestDto,
  ListQuotesResponseDto,
} from './dtos/QuoteQueryDto';
import { validateListQuotesInput } from './validators/quoteQueryValidator';
import { serializeQuote } from './serializers';

export const listQuotes = createFunction(
  async (request: CallableRequest): Promise<ListQuotesResponseDto> => {
    const input: ListQuotesRequestDto = validateListQuotesInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.listQuotesHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          dealId: input.dealId,
        });

        return {
          quotes: result.quotes.map(serializeQuote),
        };
      },
    );
  },
);
