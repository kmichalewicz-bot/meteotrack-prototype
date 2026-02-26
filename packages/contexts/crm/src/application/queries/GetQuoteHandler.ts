import { createQuoteId } from '@meteotrack/shared-kernel';
import type { Quote } from '../../domain/entities/Quote';
import type { QuoteRepository } from '../../domain/ports/driven';
import { HttpsError } from 'firebase-functions/v2/https';

export interface GetQuoteQuery {
  quoteId: string;
}

export type GetQuoteResult = Quote;

export class GetQuoteHandler {
  constructor(private readonly quoteRepo: QuoteRepository) {}

  async execute(query: GetQuoteQuery): Promise<GetQuoteResult> {
    const quote = await this.quoteRepo.findById(createQuoteId(query.quoteId));
    if (!quote) {
      throw new HttpsError('not-found', 'Quote not found');
    }
    return quote;
  }
}
