import type { QuoteLineItemDto, QuoteFieldScopeDto, PaymentInstallmentDto } from './QuoteLineItemDto';

export interface CreateQuoteRequestDto {
  dealId: string;
  companyId: string;
  contactId: string;
  title: string;
  season: string;
  validUntil: any; // Timestamp
  paymentTerms: string;
  templateId: string;
  lineItems?: QuoteLineItemDto[];
  fieldScopes?: QuoteFieldScopeDto[];
  paymentSchedule?: PaymentInstallmentDto[];
  discountType?: 'percentage' | 'fixed' | 'none';
  discountValue?: number;
  notes?: string | null;
}

export interface CreateQuoteResponseDto {
  quoteId: string;
  quoteNumber: string;
}
