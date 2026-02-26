import { Entity } from '@meteotrack/shared-kernel';
import type {
  RecoveryPlanId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { DegradationType } from './DegradationWarning';
import type { FinancialImpact } from '../value-objects/FinancialImpact';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RecoveryPlanProduct {
  readonly productName: string;
  readonly doseKgPerHa: number;
  readonly applicationTiming: string;
  readonly costPlnPerHa: number;
}

export interface RecoveryPlanStep {
  readonly seasonOffset: number;
  readonly seasonLabel: string;
  readonly products: ReadonlyArray<RecoveryPlanProduct>;
  readonly expectedOutcome: string;
  readonly retestRecommended: boolean;
}

export interface RecoveryPlanProps {
  readonly fieldId: FieldId;
  readonly degradationType: DegradationType;
  readonly diagnosisPl: string;
  readonly targetDescription: string;
  readonly steps: ReadonlyArray<RecoveryPlanStep>;
  readonly totalCostPlnPerHa: number;
  readonly totalDurationSeasons: number;
  readonly financialImpact: FinancialImpact;
  readonly createdAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class RecoveryPlan extends Entity<RecoveryPlanId> {
  private props: RecoveryPlanProps;

  private constructor(id: RecoveryPlanId, props: RecoveryPlanProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: RecoveryPlanId;
    fieldId: FieldId;
    degradationType: DegradationType;
    diagnosisPl: string;
    targetDescription: string;
    steps: ReadonlyArray<RecoveryPlanStep>;
    totalCostPlnPerHa: number;
    totalDurationSeasons: number;
    financialImpact: FinancialImpact;
    createdAt: Timestamp;
  }): RecoveryPlan {
    const props: RecoveryPlanProps = {
      fieldId: params.fieldId,
      degradationType: params.degradationType,
      diagnosisPl: params.diagnosisPl,
      targetDescription: params.targetDescription,
      steps: params.steps,
      totalCostPlnPerHa: params.totalCostPlnPerHa,
      totalDurationSeasons: params.totalDurationSeasons,
      financialImpact: params.financialImpact,
      createdAt: params.createdAt,
    };

    return new RecoveryPlan(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: RecoveryPlanId,
    props: RecoveryPlanProps,
  ): RecoveryPlan {
    return new RecoveryPlan(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get degradationType(): DegradationType { return this.props.degradationType; }
  get diagnosisPl(): string { return this.props.diagnosisPl; }
  get targetDescription(): string { return this.props.targetDescription; }
  get steps(): ReadonlyArray<RecoveryPlanStep> { return this.props.steps; }
  get totalCostPlnPerHa(): number { return this.props.totalCostPlnPerHa; }
  get totalDurationSeasons(): number { return this.props.totalDurationSeasons; }
  get financialImpact(): FinancialImpact { return this.props.financialImpact; }
  get createdAt(): Timestamp { return this.props.createdAt; }

  // -- Computed properties --------------------------------------------------

  get stepCount(): number {
    return this.props.steps.length;
  }

  get requiresRetest(): boolean {
    return this.props.steps.some((step) => step.retestRecommended);
  }
}
