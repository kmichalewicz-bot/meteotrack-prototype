import type { DealLineItemProps, DealStatus } from '../../../../domain/entities/Deal';

export interface ListDealsRequestDto {
  ownerId?: string;
  companyId?: string;
  status?: DealStatus;
}

export interface GetDealRequestDto {
  dealId: string;
}

export interface ListDealsByStageRequestDto {
  pipelineId: string;
}

export interface DealDto {
  id: string;
  name: string;
  companyId: string;
  contactId: string;
  pipelineId: string;
  stageId: string;
  value: number;
  currency: 'PLN';
  season: string;
  expectedCloseDate: any;
  stageEnteredAt: any;
  lineItems: DealLineItemProps[];
  ownerId: string;
  lostReason: string | null;
  notes: string | null;
  tags: string[];
  status: DealStatus;
  createdAt: any;
  updatedAt: any;
}

export interface ListDealsResponseDto {
  deals: DealDto[];
}

export interface StageWithDealsDto {
  stageId: string;
  stageName: string;
  color: string;
  probability: number;
  rottingDays: number | null;
  type: string;
  deals: DealDto[];
  totalValue: number;
}

export interface ListDealsByStageResponseDto {
  pipelineId: string;
  stages: StageWithDealsDto[];
}
