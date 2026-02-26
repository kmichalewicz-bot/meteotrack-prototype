import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

import type { SendQuoteRequestDto, SendQuoteResponseDto } from './dtos/SendQuoteDto';
import { validateSendQuoteInput } from './validators/sendQuoteValidator';

export const sendQuote = createFunction(
  async (request: CallableRequest): Promise<SendQuoteResponseDto> => {
    const input: SendQuoteRequestDto = validateSendQuoteInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.sendQuoteHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          quoteId: input.quoteId,
        });

        return {
          success: result.success,
          shareToken: result.shareToken,
          shareUrl: result.shareUrl,
        };
      },
    );
  },
);
