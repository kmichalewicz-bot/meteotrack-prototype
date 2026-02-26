import type { QuoteLineItemDto, QuoteLineItemPublicDto, QuoteFieldScopeDto, PaymentInstallmentDto } from './QuoteLineItemDto';
import type { QuoteStatus } from '../../../../domain/entities/Quote';

export interface ListQuotesRequestDto {
  dealId: string;
}

export interface GetQuoteRequestDto {
  quoteId: string;
}

export interface GetQuoteByTokenRequestDto {
  token: string;
}

export interface QuoteDto {
  id: string;
  quoteNumber: string;
  version: number;
  dealId: string;
  companyId: string;
  contactId: string;
  ownerId: string;
  title: string;
  season: string;
  lineItems: QuoteLineItemDto[];
  fieldScopes: QuoteFieldScopeDto[];
  paymentSchedule: PaymentInstallmentDto[];
  subtotalNet: number;
  discountType: 'percentage' | 'fixed' | 'none';
  discountValue: number;
  discountAmount: number;
  totalNet: number;
  vatAmount: number;
  totalGross: number;
  validUntil: any;
  paymentTerms: string;
  notes: string | null;
  status: QuoteStatus;
  sentAt: any;
  viewedAt: any;
  acceptedAt: any;
  rejectedAt: any;
  pdfUrl: string | null;
  shareToken: string | null;
  templateId: string;
  createdAt: any;
  updatedAt: any;
}

// Public view - no internal cost/margin data
export interface QuotePublicDto {
  id: string;
  quoteNumber: string;
  version: number;
  companyId: string;
  contactId: string;
  title: string;
  season: string;
  lineItems: QuoteLineItemPublicDto[];
  fieldScopes: QuoteFieldScopeDto[];
  paymentSchedule: PaymentInstallmentDto[];
  subtotalNet: number;
  discountType: 'percentage' | 'fixed' | 'none';
  discountValue: number;
  discountAmount: number;
  totalNet: number;
  vatAmount: number;
  totalGross: number;
  validUntil: any;
  paymentTerms: string;
  notes: string | null;
  status: QuoteStatus;
}

export interface ListQuotesResponseDto {
  quotes: QuoteDto[];
}
