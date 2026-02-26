import { createQuoteId } from '@meteotrack/shared-kernel';
import type { QuoteView } from '../../domain/entities/QuoteView';
import type { QuoteViewRepository } from '../../domain/ports/driven';

export interface ListQuoteViewsQuery {
  quoteId: string;
}

export interface ListQuoteViewsResult {
  views: ReadonlyArray<QuoteView>;
  total: number;
}

export class ListQuoteViewsHandler {
  constructor(private readonly quoteViewRepo: QuoteViewRepository) {}

  async execute(query: ListQuoteViewsQuery): Promise<ListQuoteViewsResult> {
    const quoteId = createQuoteId(query.quoteId);
    const [views, total] = await Promise.all([
      this.quoteViewRepo.listByQuote(quoteId),
      this.quoteViewRepo.countByQuote(quoteId),
    ]);
    return { views, total };
  }
}
