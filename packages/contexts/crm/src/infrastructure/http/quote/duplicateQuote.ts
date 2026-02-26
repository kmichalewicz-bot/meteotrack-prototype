import type { CallableRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { createUserId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction, getDb } from '../helpers';
import { crmConfigDoc } from '../../persistence/collections';

const duplicateQuoteSchema = z.object({
  quoteId: z.string().min(1),
});

export const duplicateQuote = createFunction(
  async (request: CallableRequest): Promise<{ quoteId: string; quoteNumber: string }> => {
    const input = duplicateQuoteSchema.parse(request.data);

    // Generate quote number with atomic counter
    const db = getDb();
    const configRef = crmConfigDoc(db);
    const year = new Date().getFullYear();

    let quoteNumber = '';
    await db.runTransaction(async (tx) => {
      const configSnap = await tx.get(configRef);
      const currentCounter = configSnap.exists
        ? ((configSnap.data()?.quoteCounter ?? 0) as number)
        : 0;
      const nextCounter = currentCounter + 1;
      tx.set(configRef, { quoteCounter: nextCounter, lastQuoteYear: year }, { merge: true });
      quoteNumber = `Q-${year}-${nextCounter.toString().padStart(5, '0')}`;
    });

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.duplicateQuoteHandler();
      },
      async (handler, _data, uid) => {
        const result = await handler.execute({
          sourceQuoteId: input.quoteId,
          quoteNumber,
          userId: uid,
        });

        return {
          quoteId: result.quoteId as string,
          quoteNumber: result.quoteNumber,
        };
      },
    );
  },
);
