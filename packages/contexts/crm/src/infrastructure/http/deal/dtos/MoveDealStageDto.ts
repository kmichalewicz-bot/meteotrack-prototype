import type { DealStatus } from '../../../../domain/entities/Deal';

export interface MoveDealStageRequestDto {
  dealId: string;
  newStageId: string;
}

export interface MoveDealStageResponseDto {
  success: boolean;
  newStatus: DealStatus;
}
