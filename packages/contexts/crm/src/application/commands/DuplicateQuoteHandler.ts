import {
  createQuoteId,
  createUserId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type { UserId, QuoteId } from '@meteotrack/shared-kernel';
import { Quote } from '../../domain/entities/Quote';
import type { QuoteRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';
import { DEFAULT_VALIDITY_DAYS } from '../../domain/value-objects/product-constants';

export interface DuplicateQuoteCommand {
  sourceQuoteId: string;
  quoteNumber: string;
  userId: string;
}

export interface DuplicateQuoteResult {
  quoteId: QuoteId;
  quoteNumber: string;
}

export class DuplicateQuoteHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: DuplicateQuoteCommand): Promise<DuplicateQuoteResult> {
    const sourceQuote = await this.quoteRepo.findById(createQuoteId(cmd.sourceQuoteId));
    if (!sourceQuote) {
      throw new HttpsError('not-found', 'Source quote not found');
    }

    const now = new Date();
    const validUntilDate = new Date(now.getTime() + DEFAULT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);

    const newQuote = Quote.create({
      id: createQuoteId(crypto.randomUUID()),
      quoteNumber: cmd.quoteNumber,
      dealId: sourceQuote.dealId,
      companyId: sourceQuote.companyId,
      contactId: sourceQuote.contactId,
      ownerId: createUserId(cmd.userId),
      title: `${sourceQuote.title} (kopia)`,
      season: sourceQuote.season,
      lineItems: sourceQuote.lineItems,
      fieldScopes: sourceQuote.fieldScopes,
      paymentSchedule: sourceQuote.paymentSchedule,
      discountType: sourceQuote.discountType,
      discountValue: sourceQuote.discountValue,
      validUntil: createTimestamp(validUntilDate),
      paymentTerms: sourceQuote.paymentTerms,
      notes: sourceQuote.notes,
      templateId: sourceQuote.templateId,
    });

    await this.quoteRepo.save(newQuote);
    await this.eventPublisher.publishMany(newQuote.clearDomainEvents());

    return {
      quoteId: newQuote.id,
      quoteNumber: cmd.quoteNumber,
    };
  }
}
