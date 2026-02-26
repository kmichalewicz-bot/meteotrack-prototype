import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  FieldId,
  FarmId,
  AccountId,
  CadastralParcelId,
  CropRotationEntryId,
  LpisParcelId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import type { BoundarySource } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SoilCategory =
  | 'glina_lekka'
  | 'glina_srednia'
  | 'glina_ciezka'
  | 'piasek_gliniasty'
  | 'piasek_luzny'
  | 'czarnoziem'
  | 'torf'
  | 'less'
  | 'redzina';

export type FieldStatus = 'active' | 'fallow' | 'archived' | 'pending_review';

export interface FormalDesignation {
  readonly seasonYear: number;
  readonly designation: string;
  readonly applicationId: string | null;
}

export interface FieldProps {
  readonly farmId: FarmId;
  readonly accountId: AccountId;
  readonly name: string;
  readonly formalDesignations: ReadonlyArray<FormalDesignation>;
  readonly displayColor: string;
  readonly status: FieldStatus;
  readonly boundary: GeoPolygon | null;
  readonly boundarySource: BoundarySource | null;
  readonly areaHectares: number;
  readonly centroid: GeoPoint | null;
  readonly cadastralParcelIds: ReadonlyArray<CadastralParcelId>;
  readonly soilCategory: SoilCategory | null;
  readonly lpisParcelId: LpisParcelId | null;
  readonly currentCropRotationEntryId: CropRotationEntryId | null;
  readonly currentCropName: string | null;
  readonly currentCropVariety: string | null;
  readonly previousCropName: string | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly createdBy: string;
}

export type { BoundarySource } from '../events';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'Field',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Field extends AggregateRoot<FieldId> {
  private props: FieldProps;

  private constructor(id: FieldId, props: FieldProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------

  static create(params: {
    id: FieldId;
    farmId: FarmId;
    accountId: AccountId;
    name: string;
    displayColor?: string;
    boundary?: GeoPolygon | null;
    boundarySource?: BoundarySource | null;
    areaHectares?: number;
    centroid?: GeoPoint | null;
    soilCategory?: SoilCategory | null;
    lpisParcelId?: LpisParcelId | null;
    createdBy: string;
  }): Field {
    const now = createTimestamp();

    const props: FieldProps = {
      farmId: params.farmId,
      accountId: params.accountId,
      name: params.name,
      formalDesignations: [],
      displayColor: params.displayColor ?? '#4CAF50',
      status: 'active',
      boundary: params.boundary ?? null,
      boundarySource: params.boundarySource ?? null,
      areaHectares: params.areaHectares ?? 0,
      centroid: params.centroid ?? null,
      cadastralParcelIds: [],
      soilCategory: params.soilCategory ?? null,
      lpisParcelId: params.lpisParcelId ?? null,
      currentCropRotationEntryId: null,
      currentCropName: null,
      currentCropVariety: null,
      previousCropName: null,
      createdAt: now,
      updatedAt: now,
      createdBy: params.createdBy,
    };

    const field = new Field(params.id, props);

    field.addDomainEvent({
      ...makeEventBase('farm-management.field.created', params.id as string),
      fieldId: params.id,
      farmId: params.farmId,
      name: params.name,
      boundarySource: params.boundarySource ?? undefined,
    });

    return field;
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(id: FieldId, props: FieldProps): Field {
    return new Field(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get farmId(): FarmId { return this.props.farmId; }
  get accountId(): AccountId { return this.props.accountId; }
  get name(): string { return this.props.name; }
  get formalDesignations(): ReadonlyArray<FormalDesignation> {
    return this.props.formalDesignations;
  }
  get displayColor(): string { return this.props.displayColor; }
  get status(): FieldStatus { return this.props.status; }
  get boundary(): GeoPolygon | null { return this.props.boundary; }
  get boundarySource(): BoundarySource | null {
    return this.props.boundarySource;
  }
  get areaHectares(): number { return this.props.areaHectares; }
  get centroid(): GeoPoint | null { return this.props.centroid; }
  get cadastralParcelIds(): ReadonlyArray<CadastralParcelId> {
    return this.props.cadastralParcelIds;
  }
  get soilCategory(): SoilCategory | null { return this.props.soilCategory; }
  get lpisParcelId(): LpisParcelId | null { return this.props.lpisParcelId; }
  get currentCropRotationEntryId(): CropRotationEntryId | null {
    return this.props.currentCropRotationEntryId;
  }
  get currentCropName(): string | null { return this.props.currentCropName; }
  get currentCropVariety(): string | null {
    return this.props.currentCropVariety;
  }
  get previousCropName(): string | null { return this.props.previousCropName; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }
  get createdBy(): string { return this.props.createdBy; }

  // -- Commands ---------------------------------------------------------

  updateBoundary(
    boundary: GeoPolygon,
    source: BoundarySource,
    areaHa: number,
    centroid: GeoPoint,
  ): void {
    const previousAreaHa = this.props.areaHectares;

    this.props = {
      ...this.props,
      boundary,
      boundarySource: source,
      areaHectares: areaHa,
      centroid,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.field.boundary-updated',
        this._id as string,
      ),
      fieldId: this._id,
      previousAreaHa,
      newAreaHa: areaHa,
      source,
    });
  }

  updateName(name: string): void {
    this.props = {
      ...this.props,
      name,
      updatedAt: createTimestamp(),
    };
  }

  updateStatus(status: FieldStatus): void {
    this.props = {
      ...this.props,
      status,
      updatedAt: createTimestamp(),
    };
  }

  updateDisplayColor(displayColor: string): void {
    this.props = {
      ...this.props,
      displayColor,
      updatedAt: createTimestamp(),
    };
  }

  updateSoilCategory(soilCategory: SoilCategory | null): void {
    this.props = {
      ...this.props,
      soilCategory,
      updatedAt: createTimestamp(),
    };
  }

  assignToFarm(newFarmId: FarmId, seasonYear: number): void {
    const previousFarmId = this.props.farmId;

    this.props = {
      ...this.props,
      farmId: newFarmId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.field.assigned-to-farm',
        this._id as string,
      ),
      fieldId: this._id,
      previousFarmId,
      newFarmId,
      seasonYear,
    });
  }

  addFormalDesignation(designation: FormalDesignation): void {
    this.props = {
      ...this.props,
      formalDesignations: [...this.props.formalDesignations, designation],
      updatedAt: createTimestamp(),
    };
  }

  linkCadastralParcel(parcelId: CadastralParcelId): void {
    const alreadyLinked = this.props.cadastralParcelIds.some(
      (id) => id === parcelId,
    );
    if (alreadyLinked) return;

    this.props = {
      ...this.props,
      cadastralParcelIds: [...this.props.cadastralParcelIds, parcelId],
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.cadastral-parcel.linked',
        this._id as string,
      ),
      fieldId: this._id,
      parcelId,
      fullNumber: parcelId as string,
    });
  }

  unlinkCadastralParcel(parcelId: CadastralParcelId): void {
    this.props = {
      ...this.props,
      cadastralParcelIds: this.props.cadastralParcelIds.filter(
        (id) => id !== parcelId,
      ),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.cadastral-parcel.unlinked',
        this._id as string,
      ),
      fieldId: this._id,
      parcelId,
    });
  }

  updateCrop(
    cropName: string,
    variety: string | null,
    entryId: CropRotationEntryId,
  ): void {
    this.props = {
      ...this.props,
      previousCropName: this.props.currentCropName,
      currentCropName: cropName,
      currentCropVariety: variety,
      currentCropRotationEntryId: entryId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.crop-rotation.recorded',
        this._id as string,
      ),
      fieldId: this._id,
      entryId,
      cropName,
      seasonYear: new Date().getFullYear(),
    });
  }

  delete(): void {
    this.props = {
      ...this.props,
      status: 'archived',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.field.deleted',
        this._id as string,
      ),
      fieldId: this._id,
      farmId: this.props.farmId,
    });
  }
}
