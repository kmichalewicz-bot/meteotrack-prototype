import { createQuoteId } from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import type { QuoteLineItemProps, QuoteFieldScopeProps, PaymentInstallmentProps } from '../../domain/entities/Quote';
import type { QuoteRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface UpdateQuoteCommand {
  quoteId: string;
  title?: string;
  season?: string;
  validUntil?: Timestamp;
  paymentTerms?: string;
  notes?: string | null;
  templateId?: string;
  lineItems?: QuoteLineItemProps[];
  fieldScopes?: QuoteFieldScopeProps[];
  paymentSchedule?: PaymentInstallmentProps[];
  discountType?: 'percentage' | 'fixed' | 'none';
  discountValue?: number;
}

export interface UpdateQuoteResult {
  success: boolean;
}

export class UpdateQuoteHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateQuoteCommand): Promise<UpdateQuoteResult> {
    const quote = await this.quoteRepo.findById(createQuoteId(cmd.quoteId));
    if (!quote) {
      throw new HttpsError('not-found', 'Quote not found');
    }

    if (quote.status !== 'draft') {
      throw new HttpsError('failed-precondition', 'Only draft quotes can be edited');
    }

    quote.updateDetails({
      title: cmd.title,
      season: cmd.season,
      validUntil: cmd.validUntil,
      paymentTerms: cmd.paymentTerms,
      notes: cmd.notes,
      templateId: cmd.templateId,
    });

    // Replace line items if provided
    if (cmd.lineItems) {
      for (const existing of quote.lineItems) {
        quote.removeLineItem(existing.id);
      }
      for (const item of cmd.lineItems) {
        quote.addLineItem(item);
      }
    }

    // Replace field scopes if provided
    if (cmd.fieldScopes) {
      quote.setFieldScopes(cmd.fieldScopes);
    }

    // Replace payment schedule if provided
    if (cmd.paymentSchedule) {
      quote.setPaymentSchedule(cmd.paymentSchedule);
    }

    quote.recalculate();
    await this.quoteRepo.save(quote);

    await this.eventPublisher.publishMany(quote.clearDomainEvents());

    return { success: true };
  }
}
