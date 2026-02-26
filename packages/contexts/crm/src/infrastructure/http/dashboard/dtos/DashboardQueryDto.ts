// Request DTOs
export interface GetDashboardRequestDto {
  // Empty for now - no filters (could add dateRange in future)
}

// Response DTOs
export interface DealsByStageDto {
  stageId: string;
  count: number;
  value: number;
}

export interface DashboardDto {
  totalOpenDeals: number;
  totalOpenValue: number;
  wonDealsCount: number;
  wonDealsValue: number;
  lostDealsCount: number;
  totalDeals: number;
  dealsByStage: DealsByStageDto[];
}
