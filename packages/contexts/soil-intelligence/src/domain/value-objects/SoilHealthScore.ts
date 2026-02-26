import { ValueObject, ValidationError } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type HealthGrade = 'A' | 'B' | 'C' | 'D' | 'E';

export interface SoilHealthScoreProps {
  readonly numericScore: number;
  readonly grade: HealthGrade;
  readonly cecBalanceScore: number;
  readonly phOptimalityScore: number;
  readonly macronutrientScore: number;
  readonly organicMatterScore: number;
  readonly spatialUniformityScore: number;
  readonly trendScore: number;
  readonly regionalPercentile: number | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WEIGHTS = {
  cecBalance: 0.25,
  phOptimality: 0.20,
  macronutrient: 0.20,
  organicMatter: 0.15,
  spatialUniformity: 0.10,
  trend: 0.10,
} as const;

const GRADE_LABELS_PL: Record<HealthGrade, string> = {
  A: 'Doskonała',
  B: 'Dobra',
  C: 'Przeciętna',
  D: 'Słaba',
  E: 'Krytyczna',
};

// ---------------------------------------------------------------------------
// Value Object
// ---------------------------------------------------------------------------

export class SoilHealthScore extends ValueObject<SoilHealthScoreProps> {
  // -- Factory --------------------------------------------------------------

  static compute(params: {
    cecBalanceScore: number;
    phOptimalityScore: number;
    macronutrientScore: number;
    organicMatterScore: number;
    spatialUniformityScore: number;
    trendScore: number;
    regionalPercentile?: number | null;
  }): SoilHealthScore {
    const subScores = [
      params.cecBalanceScore,
      params.phOptimalityScore,
      params.macronutrientScore,
      params.organicMatterScore,
      params.spatialUniformityScore,
      params.trendScore,
    ];

    for (const score of subScores) {
      if (score < 0 || score > 100) {
        throw new ValidationError('All sub-scores must be between 0 and 100');
      }
    }

    const numericScore = Math.round(
      params.cecBalanceScore * WEIGHTS.cecBalance +
      params.phOptimalityScore * WEIGHTS.phOptimality +
      params.macronutrientScore * WEIGHTS.macronutrient +
      params.organicMatterScore * WEIGHTS.organicMatter +
      params.spatialUniformityScore * WEIGHTS.spatialUniformity +
      params.trendScore * WEIGHTS.trend,
    );

    let grade: HealthGrade;
    if (numericScore >= 85) {
      grade = 'A';
    } else if (numericScore >= 70) {
      grade = 'B';
    } else if (numericScore >= 50) {
      grade = 'C';
    } else if (numericScore >= 30) {
      grade = 'D';
    } else {
      grade = 'E';
    }

    return new SoilHealthScore({
      numericScore,
      grade,
      cecBalanceScore: params.cecBalanceScore,
      phOptimalityScore: params.phOptimalityScore,
      macronutrientScore: params.macronutrientScore,
      organicMatterScore: params.organicMatterScore,
      spatialUniformityScore: params.spatialUniformityScore,
      trendScore: params.trendScore,
      regionalPercentile: params.regionalPercentile ?? null,
    });
  }

  // -- Getters --------------------------------------------------------------

  get numericScore(): number { return this.props.numericScore; }
  get grade(): HealthGrade { return this.props.grade; }
  get cecBalanceScore(): number { return this.props.cecBalanceScore; }
  get phOptimalityScore(): number { return this.props.phOptimalityScore; }
  get macronutrientScore(): number { return this.props.macronutrientScore; }
  get organicMatterScore(): number { return this.props.organicMatterScore; }
  get spatialUniformityScore(): number { return this.props.spatialUniformityScore; }
  get trendScore(): number { return this.props.trendScore; }
  get regionalPercentile(): number | null { return this.props.regionalPercentile; }

  // -- Polish label ---------------------------------------------------------

  get polishLabel(): string {
    return GRADE_LABELS_PL[this.props.grade];
  }
}
