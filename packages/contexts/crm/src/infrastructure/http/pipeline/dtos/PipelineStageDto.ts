/**
 * Shared DTO for Pipeline Stage (used across all operations)
 */
export interface PipelineStageDto {
  readonly id: string;
  readonly name: string;
  readonly probability: number;
  readonly rottingDays: number | null;
  readonly color: string;
  readonly sortOrder: number;
  readonly type: 'open' | 'won' | 'lost' | 'hold';
}
