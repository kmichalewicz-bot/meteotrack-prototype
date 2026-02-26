import { Entity } from '@meteotrack/shared-kernel';
import type {
  DegradationWarningId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DegradationType =
  | 'ca_dominance'
  | 'mg_deficiency'
  | 'k_deficiency'
  | 'na_toxicity'
  | 'cec_decline'
  | 'om_decline'
  | 'ph_drift';

export type WarningSeverity = 'info' | 'warning' | 'critical';

export interface DegradationWarningProps {
  readonly fieldId: FieldId;
  readonly type: DegradationType;
  readonly severity: WarningSeverity;
  readonly titlePl: string;
  readonly descriptionPl: string;
  readonly currentValue: number;
  readonly thresholdValue: number;
  readonly estimatedCostPlnPerHa: number;
  readonly detectedAt: Timestamp;
  readonly acknowledgedAt: Timestamp | null;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class DegradationWarning extends Entity<DegradationWarningId> {
  private props: DegradationWarningProps;

  private constructor(id: DegradationWarningId, props: DegradationWarningProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: detect from analysis data -----------------------------------

  static detect(params: {
    id: DegradationWarningId;
    fieldId: FieldId;
    type: DegradationType;
    titlePl: string;
    descriptionPl: string;
    currentValue: number;
    thresholdValue: number;
    estimatedCostPlnPerHa: number;
    detectedAt: Timestamp;
  }): DegradationWarning {
    const { currentValue, thresholdValue } = params;
    const deviation = Math.abs(currentValue - thresholdValue);
    const relativeDeviation = thresholdValue !== 0
      ? deviation / Math.abs(thresholdValue)
      : deviation;

    let severity: WarningSeverity;
    if (relativeDeviation > 0.5) {
      severity = 'critical';
    } else if (relativeDeviation > 0.2) {
      severity = 'warning';
    } else {
      severity = 'info';
    }

    const props: DegradationWarningProps = {
      fieldId: params.fieldId,
      type: params.type,
      severity,
      titlePl: params.titlePl,
      descriptionPl: params.descriptionPl,
      currentValue: params.currentValue,
      thresholdValue: params.thresholdValue,
      estimatedCostPlnPerHa: params.estimatedCostPlnPerHa,
      detectedAt: params.detectedAt,
      acknowledgedAt: null,
    };

    return new DegradationWarning(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: DegradationWarningId,
    props: DegradationWarningProps,
  ): DegradationWarning {
    return new DegradationWarning(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get type(): DegradationType { return this.props.type; }
  get severity(): WarningSeverity { return this.props.severity; }
  get titlePl(): string { return this.props.titlePl; }
  get descriptionPl(): string { return this.props.descriptionPl; }
  get currentValue(): number { return this.props.currentValue; }
  get thresholdValue(): number { return this.props.thresholdValue; }
  get estimatedCostPlnPerHa(): number { return this.props.estimatedCostPlnPerHa; }
  get detectedAt(): Timestamp { return this.props.detectedAt; }
  get acknowledgedAt(): Timestamp | null { return this.props.acknowledgedAt; }

  get isAcknowledged(): boolean {
    return this.props.acknowledgedAt !== null;
  }

  // -- Commands -------------------------------------------------------------

  acknowledge(at: Timestamp): void {
    this.props = { ...this.props, acknowledgedAt: at };
  }
}
