import type { Quote } from '../../domain/entities/Quote';
import type { QuoteRepository, QuoteViewRepository } from '../../domain/ports/driven';
import { QuoteView } from '../../domain/entities/QuoteView';
import { HttpsError } from 'firebase-functions/v2/https';

export interface GetQuoteByTokenQuery {
  token: string;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
}

export type GetQuoteByTokenResult = Quote;

export class GetQuoteByTokenHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly quoteViewRepo: QuoteViewRepository,
  ) {}

  async execute(query: GetQuoteByTokenQuery): Promise<GetQuoteByTokenResult> {
    const quote = await this.quoteRepo.findByToken(query.token);
    if (!quote) {
      throw new HttpsError('not-found', 'Quote not found');
    }

    // Always record the view
    try {
      const view = QuoteView.create({
        quoteId: quote.id,
        ipAddress: query.ipAddress ?? null,
        userAgent: query.userAgent ?? null,
        referrer: query.referrer ?? null,
      });
      await this.quoteViewRepo.save(view);
    } catch {
      // View tracking is non-critical — do not fail the request
    }

    // Mark as viewed only on first view (status transition: sent → viewed)
    if (quote.status === 'sent') {
      quote.markViewed();
      await this.quoteRepo.save(quote);
    }

    return quote;
  }
}
