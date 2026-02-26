import { createQuoteId, createUserId } from '@meteotrack/shared-kernel';
import type { QuoteRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface ReassignQuoteCommand {
  quoteId: string;
  newOwnerId: string;
}

export class ReassignQuoteHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: ReassignQuoteCommand): Promise<void> {
    const quote = await this.quoteRepo.findById(createQuoteId(cmd.quoteId));
    if (!quote) {
      throw new HttpsError('not-found', 'Quote not found');
    }

    quote.reassign(createUserId(cmd.newOwnerId));
    await this.quoteRepo.save(quote);
    await this.eventPublisher.publishMany(quote.clearDomainEvents());
  }
}
