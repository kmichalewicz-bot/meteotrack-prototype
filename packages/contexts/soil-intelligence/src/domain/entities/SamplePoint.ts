import { Entity } from '@meteotrack/shared-kernel';
import type {
  SamplePointId,
  FieldId,
  LabOrderId,
  GeoPoint,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { CationSaturation } from '../value-objects/CationSaturation';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SamplePointProps {
  readonly fieldId: FieldId;
  readonly location: GeoPoint;
  readonly sampleNumber: number;
  readonly collectedAt: Timestamp;
  readonly labOrderId: LabOrderId | null;
  readonly cecMePer100g: number;
  readonly cationSaturation: CationSaturation;
  readonly phKcl: number;
  readonly phosphorusMg: number;
  readonly potassiumMg: number;
  readonly magnesiumMg: number;
  readonly organicMatterPct: number;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class SamplePoint extends Entity<SamplePointId> {
  private props: SamplePointProps;

  private constructor(id: SamplePointId, props: SamplePointProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: SamplePointId;
    fieldId: FieldId;
    location: GeoPoint;
    sampleNumber: number;
    collectedAt: Timestamp;
    labOrderId: LabOrderId | null;
    cecMePer100g: number;
    cationSaturation: CationSaturation;
    phKcl: number;
    phosphorusMg: number;
    potassiumMg: number;
    magnesiumMg: number;
    organicMatterPct: number;
  }): SamplePoint {
    const props: SamplePointProps = {
      fieldId: params.fieldId,
      location: params.location,
      sampleNumber: params.sampleNumber,
      collectedAt: params.collectedAt,
      labOrderId: params.labOrderId,
      cecMePer100g: params.cecMePer100g,
      cationSaturation: params.cationSaturation,
      phKcl: params.phKcl,
      phosphorusMg: params.phosphorusMg,
      potassiumMg: params.potassiumMg,
      magnesiumMg: params.magnesiumMg,
      organicMatterPct: params.organicMatterPct,
    };

    return new SamplePoint(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: SamplePointId,
    props: SamplePointProps,
  ): SamplePoint {
    return new SamplePoint(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get location(): GeoPoint { return this.props.location; }
  get sampleNumber(): number { return this.props.sampleNumber; }
  get collectedAt(): Timestamp { return this.props.collectedAt; }
  get labOrderId(): LabOrderId | null { return this.props.labOrderId; }
  get cecMePer100g(): number { return this.props.cecMePer100g; }
  get cationSaturation(): CationSaturation { return this.props.cationSaturation; }
  get phKcl(): number { return this.props.phKcl; }
  get phosphorusMg(): number { return this.props.phosphorusMg; }
  get potassiumMg(): number { return this.props.potassiumMg; }
  get magnesiumMg(): number { return this.props.magnesiumMg; }
  get organicMatterPct(): number { return this.props.organicMatterPct; }

  // -- Commands -------------------------------------------------------------

  linkLabOrder(labOrderId: LabOrderId): void {
    this.props = { ...this.props, labOrderId };
  }
}
