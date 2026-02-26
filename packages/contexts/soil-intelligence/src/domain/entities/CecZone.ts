import { Entity } from '@meteotrack/shared-kernel';
import type {
  CecZoneId,
  FieldId,
  ManagementZoneId,
  SamplePointId,
  GeoPolygon,
} from '@meteotrack/shared-kernel';
import type { CecClassification } from '../value-objects/CecClassification';
import type { CationSaturation } from '../value-objects/CationSaturation';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DosageStrategy = 'frequent_small' | 'standard' | 'large_single';

export interface CecZoneProps {
  readonly fieldId: FieldId;
  readonly managementZoneId: ManagementZoneId;
  readonly zoneName: string;
  readonly boundary: GeoPolygon;
  readonly areaHectares: number;
  readonly avgCec: number;
  readonly cecClassification: CecClassification;
  readonly avgCationSaturation: CationSaturation;
  readonly samplePointIds: ReadonlyArray<SamplePointId>;
  readonly dosageStrategy: DosageStrategy;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class CecZone extends Entity<CecZoneId> {
  private props: CecZoneProps;

  private constructor(id: CecZoneId, props: CecZoneProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: CecZoneId;
    fieldId: FieldId;
    managementZoneId: ManagementZoneId;
    zoneName: string;
    boundary: GeoPolygon;
    areaHectares: number;
    avgCec: number;
    cecClassification: CecClassification;
    avgCationSaturation: CationSaturation;
    samplePointIds: ReadonlyArray<SamplePointId>;
    dosageStrategy: DosageStrategy;
  }): CecZone {
    const props: CecZoneProps = {
      fieldId: params.fieldId,
      managementZoneId: params.managementZoneId,
      zoneName: params.zoneName,
      boundary: params.boundary,
      areaHectares: params.areaHectares,
      avgCec: params.avgCec,
      cecClassification: params.cecClassification,
      avgCationSaturation: params.avgCationSaturation,
      samplePointIds: params.samplePointIds,
      dosageStrategy: params.dosageStrategy,
    };

    return new CecZone(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: CecZoneId,
    props: CecZoneProps,
  ): CecZone {
    return new CecZone(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get managementZoneId(): ManagementZoneId { return this.props.managementZoneId; }
  get zoneName(): string { return this.props.zoneName; }
  get boundary(): GeoPolygon { return this.props.boundary; }
  get areaHectares(): number { return this.props.areaHectares; }
  get avgCec(): number { return this.props.avgCec; }
  get cecClassification(): CecClassification { return this.props.cecClassification; }
  get avgCationSaturation(): CationSaturation { return this.props.avgCationSaturation; }
  get samplePointIds(): ReadonlyArray<SamplePointId> { return this.props.samplePointIds; }
  get dosageStrategy(): DosageStrategy { return this.props.dosageStrategy; }

  // -- Commands -------------------------------------------------------------

  updateBoundary(boundary: GeoPolygon, areaHectares: number): void {
    this.props = { ...this.props, boundary, areaHectares };
  }

  addSamplePoint(samplePointId: SamplePointId): void {
    if (this.props.samplePointIds.includes(samplePointId)) {
      return;
    }
    this.props = {
      ...this.props,
      samplePointIds: [...this.props.samplePointIds, samplePointId],
    };
  }
}
