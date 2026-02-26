import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  TreatmentId,
  TreatmentTypeId,
  FarmId,
  FieldId,
  AccountId,
  InventoryItemId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { ProductCategory, MeasureUnit } from './InventoryItem';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TreatmentStatus =
  | 'draft'
  | 'planned'
  | 'assigned'
  | 'in_progress'
  | 'pending_review'
  | 'completed'
  | 'cancelled';

export type TreatmentCategory =
  | 'CROP_PROTECTION'
  | 'FERTILIZATION'
  | 'TILLAGE'
  | 'SOWING'
  | 'HARVEST'
  | 'OTHER';

export interface WeatherSnapshot {
  readonly temperature: number | null;
  readonly humidity: number | null;
  readonly windSpeed: number | null;
  readonly windDirection: string | null;
  readonly precipitation: number | null;
  readonly cloudCover: number | null;
  readonly source: 'auto' | 'manual';
}

export interface TreatmentProduct {
  readonly inventoryItemId: InventoryItemId;
  readonly productName: string;
  readonly category: ProductCategory;
  readonly registrationNumber: string | null;
  readonly dosagePerHa: number;
  readonly dosageUnit: MeasureUnit;
  readonly totalQuantity: number;
  readonly unitCost: number;
  readonly totalCost: number;
}

export interface TreatmentProps {
  readonly farmId: FarmId;
  readonly accountId: AccountId;
  readonly seasonYear: number;
  readonly treatmentTypeId: TreatmentTypeId;
  readonly treatmentTypeName: string;
  readonly category: TreatmentCategory;
  readonly status: TreatmentStatus;

  // Location
  readonly fieldIds: ReadonlyArray<FieldId>;
  readonly fieldNames: ReadonlyArray<string>;
  readonly treatedAreaHa: number;
  readonly bufferZoneHa: number | null;

  // Crop
  readonly cropName: string | null;
  readonly cropVariety: string | null;
  readonly bbchStage: string | null;

  // Purpose (SOR)
  readonly treatmentPurpose: string | null;
  readonly targetOrganism: string | null;

  // Products
  readonly products: ReadonlyArray<TreatmentProduct>;
  readonly totalCost: number;
  readonly costPerHa: number;

  // Equipment
  readonly equipmentId: string | null;
  readonly equipmentName: string | null;
  readonly operatorName: string | null;
  readonly operatorId: string | null;

  // Weather
  readonly weather: WeatherSnapshot | null;

  // Timing
  readonly plannedDate: string | null;
  readonly startedAt: Timestamp | null;
  readonly completedAt: Timestamp | null;
  readonly duration: number | null;

  // Media
  readonly photoUrls: ReadonlyArray<string>;
  readonly notes: string | null;

  // Recommendations
  readonly recommendationId: string | null;
  readonly sourceType: 'manual' | 'recommendation' | 'template' | 'task';

  // Audit
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly createdBy: string;
  readonly approvedBy: string | null;
  readonly approvedAt: Timestamp | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'Treatment',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Valid status transitions
// ---------------------------------------------------------------------------

const VALID_TRANSITIONS: Record<TreatmentStatus, TreatmentStatus[]> = {
  draft: ['planned', 'in_progress', 'cancelled'],
  planned: ['assigned', 'in_progress', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['pending_review', 'completed', 'cancelled'],
  pending_review: ['completed', 'draft'],
  completed: [],
  cancelled: [],
};

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Treatment extends AggregateRoot<TreatmentId> {
  private props: TreatmentProps;

  private constructor(id: TreatmentId, props: TreatmentProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------

  static create(params: {
    id: TreatmentId;
    farmId: FarmId;
    accountId: AccountId;
    seasonYear: number;
    treatmentTypeId: TreatmentTypeId;
    treatmentTypeName: string;
    category: TreatmentCategory;
    fieldIds: FieldId[];
    fieldNames: string[];
    treatedAreaHa: number;
    createdBy: string;
    cropName?: string | null;
    cropVariety?: string | null;
    bbchStage?: string | null;
    plannedDate?: string | null;
    sourceType?: TreatmentProps['sourceType'];
    recommendationId?: string | null;
    bufferZoneHa?: number | null;
    notes?: string | null;
  }): Treatment {
    const now = createTimestamp();

    const props: TreatmentProps = {
      farmId: params.farmId,
      accountId: params.accountId,
      seasonYear: params.seasonYear,
      treatmentTypeId: params.treatmentTypeId,
      treatmentTypeName: params.treatmentTypeName,
      category: params.category,
      status: 'draft',
      fieldIds: params.fieldIds,
      fieldNames: params.fieldNames,
      treatedAreaHa: params.treatedAreaHa,
      bufferZoneHa: params.bufferZoneHa ?? null,
      cropName: params.cropName ?? null,
      cropVariety: params.cropVariety ?? null,
      bbchStage: params.bbchStage ?? null,
      treatmentPurpose: null,
      targetOrganism: null,
      products: [],
      totalCost: 0,
      costPerHa: 0,
      equipmentId: null,
      equipmentName: null,
      operatorName: null,
      operatorId: null,
      weather: null,
      plannedDate: params.plannedDate ?? null,
      startedAt: null,
      completedAt: null,
      duration: null,
      photoUrls: [],
      notes: params.notes ?? null,
      recommendationId: params.recommendationId ?? null,
      sourceType: params.sourceType ?? 'manual',
      createdAt: now,
      updatedAt: now,
      createdBy: params.createdBy,
      approvedBy: null,
      approvedAt: null,
    };

    const treatment = new Treatment(params.id, props);

    treatment.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.created',
        params.id as string,
      ),
      treatmentId: params.id,
      farmId: params.farmId,
      category: params.category,
      treatmentTypeName: params.treatmentTypeName,
      fieldIds: params.fieldIds,
    });

    return treatment;
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(id: TreatmentId, props: TreatmentProps): Treatment {
    return new Treatment(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get farmId(): FarmId { return this.props.farmId; }
  get accountId(): AccountId { return this.props.accountId; }
  get seasonYear(): number { return this.props.seasonYear; }
  get treatmentTypeId(): TreatmentTypeId { return this.props.treatmentTypeId; }
  get treatmentTypeName(): string { return this.props.treatmentTypeName; }
  get category(): TreatmentCategory { return this.props.category; }
  get status(): TreatmentStatus { return this.props.status; }
  get fieldIds(): ReadonlyArray<FieldId> { return this.props.fieldIds; }
  get fieldNames(): ReadonlyArray<string> { return this.props.fieldNames; }
  get treatedAreaHa(): number { return this.props.treatedAreaHa; }
  get bufferZoneHa(): number | null { return this.props.bufferZoneHa; }
  get cropName(): string | null { return this.props.cropName; }
  get cropVariety(): string | null { return this.props.cropVariety; }
  get bbchStage(): string | null { return this.props.bbchStage; }
  get treatmentPurpose(): string | null { return this.props.treatmentPurpose; }
  get targetOrganism(): string | null { return this.props.targetOrganism; }
  get products(): ReadonlyArray<TreatmentProduct> { return this.props.products; }
  get totalCost(): number { return this.props.totalCost; }
  get costPerHa(): number { return this.props.costPerHa; }
  get equipmentId(): string | null { return this.props.equipmentId; }
  get equipmentName(): string | null { return this.props.equipmentName; }
  get operatorName(): string | null { return this.props.operatorName; }
  get operatorId(): string | null { return this.props.operatorId; }
  get weather(): WeatherSnapshot | null { return this.props.weather; }
  get plannedDate(): string | null { return this.props.plannedDate; }
  get startedAt(): Timestamp | null { return this.props.startedAt; }
  get completedAt(): Timestamp | null { return this.props.completedAt; }
  get duration(): number | null { return this.props.duration; }
  get photoUrls(): ReadonlyArray<string> { return this.props.photoUrls; }
  get notes(): string | null { return this.props.notes; }
  get recommendationId(): string | null { return this.props.recommendationId; }
  get sourceType(): TreatmentProps['sourceType'] { return this.props.sourceType; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }
  get createdBy(): string { return this.props.createdBy; }
  get approvedBy(): string | null { return this.props.approvedBy; }
  get approvedAt(): Timestamp | null { return this.props.approvedAt; }

  // -- Status Guards ----------------------------------------------------

  get canPlan(): boolean { return this.props.status === 'draft'; }
  get canAssign(): boolean {
    return this.props.status === 'planned' || this.props.status === 'draft';
  }
  get canStart(): boolean {
    return (
      this.props.status === 'planned' ||
      this.props.status === 'assigned' ||
      this.props.status === 'draft'
    );
  }
  get canComplete(): boolean {
    return this.props.status === 'in_progress';
  }
  get canRequestReview(): boolean {
    return this.props.status === 'in_progress';
  }
  get canApprove(): boolean {
    return this.props.status === 'pending_review';
  }
  get canReject(): boolean {
    return this.props.status === 'pending_review';
  }
  get canCancel(): boolean {
    return VALID_TRANSITIONS[this.props.status].includes('cancelled');
  }
  get isEditable(): boolean {
    return this.props.status === 'draft' || this.props.status === 'planned';
  }

  // -- Commands ---------------------------------------------------------

  addProduct(product: TreatmentProduct): void {
    if (!this.isEditable) {
      throw new Error(
        `Cannot add product to treatment in status '${this.props.status}'`,
      );
    }

    const newProducts = [...this.props.products, product];
    const newTotalCost = newProducts.reduce((sum, p) => sum + p.totalCost, 0);
    const area = this.props.treatedAreaHa || 1;

    this.props = {
      ...this.props,
      products: newProducts,
      totalCost: Math.round(newTotalCost * 100) / 100,
      costPerHa: Math.round((newTotalCost / area) * 100) / 100,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.product-added',
        this._id as string,
      ),
      treatmentId: this._id,
      productName: product.productName,
      inventoryItemId: product.inventoryItemId,
      totalQuantity: product.totalQuantity,
    });
  }

  removeProduct(inventoryItemId: InventoryItemId): void {
    if (!this.isEditable) {
      throw new Error(
        `Cannot remove product from treatment in status '${this.props.status}'`,
      );
    }

    const newProducts = this.props.products.filter(
      (p) => p.inventoryItemId !== inventoryItemId,
    );
    const newTotalCost = newProducts.reduce((sum, p) => sum + p.totalCost, 0);
    const area = this.props.treatedAreaHa || 1;

    this.props = {
      ...this.props,
      products: newProducts,
      totalCost: Math.round(newTotalCost * 100) / 100,
      costPerHa: Math.round((newTotalCost / area) * 100) / 100,
      updatedAt: createTimestamp(),
    };
  }

  updateDetails(details: {
    treatmentPurpose?: string | null;
    targetOrganism?: string | null;
    equipmentId?: string | null;
    equipmentName?: string | null;
    operatorName?: string | null;
    operatorId?: string | null;
    weather?: WeatherSnapshot | null;
    bbchStage?: string | null;
    notes?: string | null;
    plannedDate?: string | null;
  }): void {
    if (!this.isEditable) {
      throw new Error(
        `Cannot update treatment in status '${this.props.status}'`,
      );
    }

    this.props = {
      ...this.props,
      treatmentPurpose: details.treatmentPurpose ?? this.props.treatmentPurpose,
      targetOrganism: details.targetOrganism ?? this.props.targetOrganism,
      equipmentId: details.equipmentId ?? this.props.equipmentId,
      equipmentName: details.equipmentName ?? this.props.equipmentName,
      operatorName: details.operatorName ?? this.props.operatorName,
      operatorId: details.operatorId ?? this.props.operatorId,
      weather: details.weather ?? this.props.weather,
      bbchStage: details.bbchStage ?? this.props.bbchStage,
      notes: details.notes ?? this.props.notes,
      plannedDate: details.plannedDate ?? this.props.plannedDate,
      updatedAt: createTimestamp(),
    };
  }

  plan(): void {
    this.assertTransition('planned');

    this.props = {
      ...this.props,
      status: 'planned',
      updatedAt: createTimestamp(),
    };
  }

  assign(operatorId: string, operatorName: string): void {
    if (!this.canAssign) {
      throw new Error(
        `Cannot assign treatment from status '${this.props.status}'`,
      );
    }

    this.props = {
      ...this.props,
      status: 'assigned',
      operatorId,
      operatorName,
      updatedAt: createTimestamp(),
    };
  }

  start(): void {
    if (!this.canStart) {
      throw new Error(
        `Cannot start treatment from status '${this.props.status}'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'in_progress',
      startedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.started',
        this._id as string,
      ),
      treatmentId: this._id,
      farmId: this.props.farmId,
      fieldIds: this.props.fieldIds,
    });
  }

  requestReview(): void {
    if (!this.canRequestReview) {
      throw new Error(
        `Cannot request review from status '${this.props.status}'`,
      );
    }

    this.props = {
      ...this.props,
      status: 'pending_review',
      updatedAt: createTimestamp(),
    };
  }

  approve(approvedBy: string): void {
    if (!this.canApprove) {
      throw new Error(
        `Cannot approve treatment from status '${this.props.status}'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'completed',
      approvedBy,
      approvedAt: now,
      completedAt: this.props.completedAt ?? now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.completed',
        this._id as string,
      ),
      treatmentId: this._id,
      farmId: this.props.farmId,
      fieldIds: this.props.fieldIds,
      products: this.props.products,
      totalCost: this.props.totalCost,
    });
  }

  reject(rejectedBy: string, comment: string): void {
    if (!this.canReject) {
      throw new Error(
        `Cannot reject treatment from status '${this.props.status}'`,
      );
    }

    this.props = {
      ...this.props,
      status: 'draft',
      notes: comment,
      updatedAt: createTimestamp(),
    };
  }

  complete(): void {
    if (!this.canComplete) {
      throw new Error(
        `Cannot complete treatment from status '${this.props.status}'`,
      );
    }

    const now = createTimestamp();

    this.props = {
      ...this.props,
      status: 'completed',
      completedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.completed',
        this._id as string,
      ),
      treatmentId: this._id,
      farmId: this.props.farmId,
      fieldIds: this.props.fieldIds,
      products: this.props.products,
      totalCost: this.props.totalCost,
    });
  }

  cancel(reason?: string): void {
    if (!this.canCancel) {
      throw new Error(
        `Cannot cancel treatment from status '${this.props.status}'`,
      );
    }

    this.props = {
      ...this.props,
      status: 'cancelled',
      notes: reason ?? this.props.notes,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(
        'farm-management.treatment.cancelled',
        this._id as string,
      ),
      treatmentId: this._id,
      farmId: this.props.farmId,
    });
  }

  addPhoto(url: string): void {
    this.props = {
      ...this.props,
      photoUrls: [...this.props.photoUrls, url],
      updatedAt: createTimestamp(),
    };
  }

  setWeather(weather: WeatherSnapshot): void {
    this.props = {
      ...this.props,
      weather,
      updatedAt: createTimestamp(),
    };
  }

  // -- Private helpers --------------------------------------------------

  private assertTransition(to: TreatmentStatus): void {
    if (!VALID_TRANSITIONS[this.props.status].includes(to)) {
      throw new Error(
        `Cannot transition treatment from '${this.props.status}' to '${to}'`,
      );
    }
  }
}
