import {
  createQuoteId,
  createDealId,
  createCompanyId,
  createContactId,
} from '@meteotrack/shared-kernel';
import type { QuoteId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import { Quote } from '../../domain/entities/Quote';
import type { QuoteLineItemProps, QuoteFieldScopeProps, PaymentInstallmentProps } from '../../domain/entities/Quote';
import type { QuoteRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateQuoteCommand {
  quoteNumber: string; // Generated externally (atomic counter)
  dealId: string;
  companyId: string;
  contactId: string;
  ownerId: UserId;
  title: string;
  season: string;
  validUntil: Timestamp;
  paymentTerms: string;
  templateId: string;
  lineItems?: QuoteLineItemProps[];
  fieldScopes?: QuoteFieldScopeProps[];
  paymentSchedule?: PaymentInstallmentProps[];
  discountType?: 'percentage' | 'fixed' | 'none';
  discountValue?: number;
  notes?: string | null;
}

export interface CreateQuoteResult {
  quoteId: QuoteId;
  quoteNumber: string;
}

export class CreateQuoteHandler {
  constructor(
    private readonly quoteRepo: QuoteRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateQuoteCommand): Promise<CreateQuoteResult> {
    const quoteId = createQuoteId(crypto.randomUUID());

    const quote = Quote.create({
      id: quoteId,
      quoteNumber: cmd.quoteNumber,
      dealId: createDealId(cmd.dealId),
      companyId: createCompanyId(cmd.companyId),
      contactId: createContactId(cmd.contactId),
      ownerId: cmd.ownerId,
      title: cmd.title,
      season: cmd.season,
      validUntil: cmd.validUntil,
      paymentTerms: cmd.paymentTerms,
      templateId: cmd.templateId,
      lineItems: cmd.lineItems,
      fieldScopes: cmd.fieldScopes,
      paymentSchedule: cmd.paymentSchedule,
      discountType: cmd.discountType,
      discountValue: cmd.discountValue,
      notes: cmd.notes,
    });

    await this.quoteRepo.save(quote);

    await this.eventPublisher.publishMany(quote.clearDomainEvents());

    return { quoteId, quoteNumber: cmd.quoteNumber };
  }
}
