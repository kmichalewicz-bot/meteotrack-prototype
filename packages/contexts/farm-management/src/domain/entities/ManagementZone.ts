import { Entity } from '@meteotrack/shared-kernel';
import type {
  ManagementZoneId,
  FieldId,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon } from '@meteotrack/shared-kernel';
import type { ManagementZoneType } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ManagementZoneProps {
  readonly fieldId: FieldId;
  readonly name: string;
  readonly zoneType: ManagementZoneType;
  readonly boundary: GeoPolygon;
  readonly areaHectares: number;
  readonly properties: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class ManagementZone extends Entity<ManagementZoneId> {
  private props: ManagementZoneProps;

  private constructor(id: ManagementZoneId, props: ManagementZoneProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ----------------------------------------------

  static create(params: {
    id: ManagementZoneId;
    fieldId: FieldId;
    name: string;
    zoneType: ManagementZoneType;
    boundary: GeoPolygon;
    areaHectares: number;
    properties?: Record<string, unknown>;
  }): ManagementZone {
    const props: ManagementZoneProps = {
      fieldId: params.fieldId,
      name: params.name,
      zoneType: params.zoneType,
      boundary: params.boundary,
      areaHectares: params.areaHectares,
      properties: params.properties ?? {},
    };

    return new ManagementZone(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(
    id: ManagementZoneId,
    props: ManagementZoneProps,
  ): ManagementZone {
    return new ManagementZone(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get name(): string { return this.props.name; }
  get zoneType(): ManagementZoneType { return this.props.zoneType; }
  get boundary(): GeoPolygon { return this.props.boundary; }
  get areaHectares(): number { return this.props.areaHectares; }
  get properties(): Record<string, unknown> { return this.props.properties; }

  // -- Commands ---------------------------------------------------------

  updateBoundary(boundary: GeoPolygon, area: number): void {
    this.props = {
      ...this.props,
      boundary,
      areaHectares: area,
    };
  }

  updateProperties(properties: Record<string, unknown>): void {
    this.props = {
      ...this.props,
      properties: { ...this.props.properties, ...properties },
    };
  }
}
