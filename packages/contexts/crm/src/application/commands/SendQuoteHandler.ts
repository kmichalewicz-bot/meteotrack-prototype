import { createQuoteId } from '@meteotrack/shared-kernel';
import type { QuoteRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface SendQuoteCommand {
  quoteId: string;
}

export interface SendQuoteResult {
  success: boolean;
  shareToken: string;
  shareUrl: string;
}

export class SendQuoteHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: SendQuoteCommand): Promise<SendQuoteResult> {
    const quote = await this.quoteRepo.findById(createQuoteId(cmd.quoteId));
    if (!quote) {
      throw new HttpsError('not-found', 'Quote not found');
    }

    // PDF gen deferred — mark as pending
    const shareToken = crypto.randomUUID();
    quote.markSent('pending', shareToken);

    await this.quoteRepo.save(quote);

    await this.eventPublisher.publishMany(quote.clearDomainEvents());

    return {
      success: true,
      shareToken,
      shareUrl: `/quote/${shareToken}`,
    };
  }
}
