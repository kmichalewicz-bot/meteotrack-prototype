import { createDealId } from '@meteotrack/shared-kernel';
import type { Quote } from '../../domain/entities/Quote';
import type { QuoteRepository } from '../../domain/ports/driven';

export interface ListQuotesQuery {
  dealId: string;
}

export interface ListQuotesResult {
  quotes: ReadonlyArray<Quote>;
}

export class ListQuotesHandler {
  constructor(private readonly quoteRepo: QuoteRepository) {}

  async execute(query: ListQuotesQuery): Promise<ListQuotesResult> {
    const quotes = await this.quoteRepo.listByDeal(createDealId(query.dealId));
    return { quotes };
  }
}
