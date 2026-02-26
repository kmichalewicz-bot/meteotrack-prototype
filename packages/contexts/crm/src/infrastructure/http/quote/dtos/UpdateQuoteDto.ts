import type { QuoteLineItemDto, QuoteFieldScopeDto, PaymentInstallmentDto } from './QuoteLineItemDto';

export interface UpdateQuoteRequestDto {
  quoteId: string;
  title?: string;
  season?: string;
  validUntil?: any; // Timestamp
  paymentTerms?: string;
  notes?: string | null;
  templateId?: string;
  lineItems?: QuoteLineItemDto[];
  fieldScopes?: QuoteFieldScopeDto[];
  paymentSchedule?: PaymentInstallmentDto[];
  discountType?: 'percentage' | 'fixed' | 'none';
  discountValue?: number;
}

export interface UpdateQuoteResponseDto {
  success: boolean;
}
