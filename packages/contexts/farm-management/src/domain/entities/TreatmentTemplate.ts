import { Entity, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  TreatmentTemplateId,
  TreatmentTypeId,
  FarmId,
  ProductId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { TreatmentCategory } from './Treatment';
import type { MeasureUnit } from './InventoryItem';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TemplateProduct {
  readonly productId: ProductId;
  readonly productName: string;
  readonly dosagePerHa: number;
  readonly dosageUnit: MeasureUnit;
}

export interface TreatmentTemplateProps {
  readonly farmId: FarmId;
  readonly name: string;
  readonly treatmentTypeId: TreatmentTypeId;
  readonly category: TreatmentCategory;
  readonly defaultProducts: ReadonlyArray<TemplateProduct>;
  readonly defaultBbchStage: string | null;
  readonly defaultPurpose: string | null;
  readonly notes: string | null;
  readonly usageCount: number;
  readonly lastUsedAt: Timestamp | null;
  readonly createdAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class TreatmentTemplate extends Entity<TreatmentTemplateId> {
  private props: TreatmentTemplateProps;

  private constructor(id: TreatmentTemplateId, props: TreatmentTemplateProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ------------------------------------------------

  static create(params: {
    id: TreatmentTemplateId;
    farmId: FarmId;
    name: string;
    treatmentTypeId: TreatmentTypeId;
    category: TreatmentCategory;
    defaultProducts?: TemplateProduct[];
    defaultBbchStage?: string | null;
    defaultPurpose?: string | null;
    notes?: string | null;
  }): TreatmentTemplate {
    const props: TreatmentTemplateProps = {
      farmId: params.farmId,
      name: params.name,
      treatmentTypeId: params.treatmentTypeId,
      category: params.category,
      defaultProducts: params.defaultProducts ?? [],
      defaultBbchStage: params.defaultBbchStage ?? null,
      defaultPurpose: params.defaultPurpose ?? null,
      notes: params.notes ?? null,
      usageCount: 0,
      lastUsedAt: null,
      createdAt: createTimestamp(),
    };

    return new TreatmentTemplate(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: TreatmentTemplateId, props: TreatmentTemplateProps): TreatmentTemplate {
    return new TreatmentTemplate(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get farmId(): FarmId { return this.props.farmId; }
  get name(): string { return this.props.name; }
  get treatmentTypeId(): TreatmentTypeId { return this.props.treatmentTypeId; }
  get category(): TreatmentCategory { return this.props.category; }
  get defaultProducts(): ReadonlyArray<TemplateProduct> { return this.props.defaultProducts; }
  get defaultBbchStage(): string | null { return this.props.defaultBbchStage; }
  get defaultPurpose(): string | null { return this.props.defaultPurpose; }
  get notes(): string | null { return this.props.notes; }
  get usageCount(): number { return this.props.usageCount; }
  get lastUsedAt(): Timestamp | null { return this.props.lastUsedAt; }
  get createdAt(): Timestamp { return this.props.createdAt; }

  // -- Commands -----------------------------------------------------------

  recordUsage(): void {
    this.props = {
      ...this.props,
      usageCount: this.props.usageCount + 1,
      lastUsedAt: createTimestamp(),
    };
  }

  update(params: {
    name?: string;
    defaultProducts?: TemplateProduct[];
    defaultBbchStage?: string | null;
    defaultPurpose?: string | null;
    notes?: string | null;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      defaultProducts: params.defaultProducts ?? this.props.defaultProducts,
      defaultBbchStage: params.defaultBbchStage !== undefined
        ? params.defaultBbchStage
        : this.props.defaultBbchStage,
      defaultPurpose: params.defaultPurpose !== undefined
        ? params.defaultPurpose
        : this.props.defaultPurpose,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
    };
  }
}
