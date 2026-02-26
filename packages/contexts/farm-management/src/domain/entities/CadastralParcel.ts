import { Entity, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  CadastralParcelId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CadastralParcelProps {
  readonly fullNumber: string;
  readonly terytGminy: string;
  readonly obreb: string;
  readonly nrDzialki: string;
  readonly boundary: GeoPolygon | null;
  readonly areaHectares: number | null;
  readonly fieldIds: ReadonlyArray<FieldId>;
  readonly lastSyncedFromUldk: Timestamp | null;
}

export interface UldkUpdateData {
  readonly boundary?: GeoPolygon;
  readonly areaHectares?: number;
  readonly fullNumber?: string;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class CadastralParcel extends Entity<CadastralParcelId> {
  private props: CadastralParcelProps;

  private constructor(id: CadastralParcelId, props: CadastralParcelProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ----------------------------------------------

  static create(params: {
    id: CadastralParcelId;
    fullNumber: string;
    terytGminy: string;
    obreb: string;
    nrDzialki: string;
    boundary?: GeoPolygon | null;
    areaHectares?: number | null;
  }): CadastralParcel {
    const props: CadastralParcelProps = {
      fullNumber: params.fullNumber,
      terytGminy: params.terytGminy,
      obreb: params.obreb,
      nrDzialki: params.nrDzialki,
      boundary: params.boundary ?? null,
      areaHectares: params.areaHectares ?? null,
      fieldIds: [],
      lastSyncedFromUldk: null,
    };

    return new CadastralParcel(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(
    id: CadastralParcelId,
    props: CadastralParcelProps,
  ): CadastralParcel {
    return new CadastralParcel(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get fullNumber(): string { return this.props.fullNumber; }
  get terytGminy(): string { return this.props.terytGminy; }
  get obreb(): string { return this.props.obreb; }
  get nrDzialki(): string { return this.props.nrDzialki; }
  get boundary(): GeoPolygon | null { return this.props.boundary; }
  get areaHectares(): number | null { return this.props.areaHectares; }
  get fieldIds(): ReadonlyArray<FieldId> { return this.props.fieldIds; }
  get lastSyncedFromUldk(): Timestamp | null {
    return this.props.lastSyncedFromUldk;
  }

  // -- Commands ---------------------------------------------------------

  linkField(fieldId: FieldId): void {
    const alreadyLinked = this.props.fieldIds.some((id) => id === fieldId);
    if (alreadyLinked) return;

    this.props = {
      ...this.props,
      fieldIds: [...this.props.fieldIds, fieldId],
    };
  }

  unlinkField(fieldId: FieldId): void {
    this.props = {
      ...this.props,
      fieldIds: this.props.fieldIds.filter((id) => id !== fieldId),
    };
  }

  updateBoundary(boundary: GeoPolygon, area: number): void {
    this.props = {
      ...this.props,
      boundary,
      areaHectares: area,
    };
  }

  updateFromUldk(data: UldkUpdateData): void {
    this.props = {
      ...this.props,
      boundary: data.boundary ?? this.props.boundary,
      areaHectares: data.areaHectares ?? this.props.areaHectares,
      fullNumber: data.fullNumber ?? this.props.fullNumber,
      lastSyncedFromUldk: createTimestamp(),
    };
  }
}
