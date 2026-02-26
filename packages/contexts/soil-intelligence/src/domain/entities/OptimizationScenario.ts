import { Entity } from '@meteotrack/shared-kernel';
import type {
  OptimizationScenarioId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ScenarioStrategy =
  | 'yield_max'
  | 'cost_efficiency'
  | 'drought_resilience'
  | 'regenerative';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface ScenarioProduct {
  readonly productName: string;
  readonly productId: string | null;
  readonly doseKgPerHa: number;
  readonly costPlnPerHa: number;
  readonly applicationMonth: number;
  readonly applicationLabel: string;
}

export interface OptimizationScenarioProps {
  readonly fieldId: FieldId;
  readonly strategy: ScenarioStrategy;
  readonly strategyLabelPl: string;
  readonly cropName: string;
  readonly season: string;
  readonly products: ReadonlyArray<ScenarioProduct>;
  readonly totalCostPlnPerHa: number;
  readonly estimatedYieldDtPerHa: number;
  readonly estimatedYieldChangeDtPerHa: number;
  readonly roiPct: number;
  readonly riskLevel: RiskLevel;
  readonly applicationTimeline: string;
  readonly createdAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class OptimizationScenario extends Entity<OptimizationScenarioId> {
  private props: OptimizationScenarioProps;

  private constructor(id: OptimizationScenarioId, props: OptimizationScenarioProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: OptimizationScenarioId;
    fieldId: FieldId;
    strategy: ScenarioStrategy;
    strategyLabelPl: string;
    cropName: string;
    season: string;
    products: ReadonlyArray<ScenarioProduct>;
    totalCostPlnPerHa: number;
    estimatedYieldDtPerHa: number;
    estimatedYieldChangeDtPerHa: number;
    roiPct: number;
    riskLevel: RiskLevel;
    applicationTimeline: string;
    createdAt: Timestamp;
  }): OptimizationScenario {
    const props: OptimizationScenarioProps = {
      fieldId: params.fieldId,
      strategy: params.strategy,
      strategyLabelPl: params.strategyLabelPl,
      cropName: params.cropName,
      season: params.season,
      products: params.products,
      totalCostPlnPerHa: params.totalCostPlnPerHa,
      estimatedYieldDtPerHa: params.estimatedYieldDtPerHa,
      estimatedYieldChangeDtPerHa: params.estimatedYieldChangeDtPerHa,
      roiPct: params.roiPct,
      riskLevel: params.riskLevel,
      applicationTimeline: params.applicationTimeline,
      createdAt: params.createdAt,
    };

    return new OptimizationScenario(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: OptimizationScenarioId,
    props: OptimizationScenarioProps,
  ): OptimizationScenario {
    return new OptimizationScenario(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get strategy(): ScenarioStrategy { return this.props.strategy; }
  get strategyLabelPl(): string { return this.props.strategyLabelPl; }
  get cropName(): string { return this.props.cropName; }
  get season(): string { return this.props.season; }
  get products(): ReadonlyArray<ScenarioProduct> { return this.props.products; }
  get totalCostPlnPerHa(): number { return this.props.totalCostPlnPerHa; }
  get estimatedYieldDtPerHa(): number { return this.props.estimatedYieldDtPerHa; }
  get estimatedYieldChangeDtPerHa(): number { return this.props.estimatedYieldChangeDtPerHa; }
  get roiPct(): number { return this.props.roiPct; }
  get riskLevel(): RiskLevel { return this.props.riskLevel; }
  get applicationTimeline(): string { return this.props.applicationTimeline; }
  get createdAt(): Timestamp { return this.props.createdAt; }

  // -- Computed properties --------------------------------------------------

  get productCount(): number {
    return this.props.products.length;
  }

  get isProfitable(): boolean {
    return this.props.roiPct > 0;
  }
}
