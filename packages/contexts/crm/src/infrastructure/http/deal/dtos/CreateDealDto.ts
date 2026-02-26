import type { DealLineItemDto } from './DealLineItemDto';

export interface CreateDealRequestDto {
  name: string;
  companyId: string;
  contactId: string;
  pipelineId: string;
  stageId: string;
  season: string;
  expectedCloseDate?: { seconds: number; nanoseconds: number } | null;
  lineItems?: DealLineItemDto[];
  notes?: string | null;
  tags?: string[];
}

export interface CreateDealResponseDto {
  dealId: string;
}
