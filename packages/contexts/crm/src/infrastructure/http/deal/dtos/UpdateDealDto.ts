import type { DealLineItemDto } from './DealLineItemDto';

export interface UpdateDealRequestDto {
  dealId: string;
  name?: string;
  season?: string;
  expectedCloseDate?: { seconds: number; nanoseconds: number } | null;
  notes?: string | null;
  tags?: string[];
  lineItems?: DealLineItemDto[];
}

export interface UpdateDealResponseDto {
  success: boolean;
}
