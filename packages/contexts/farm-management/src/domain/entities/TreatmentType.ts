import { Entity, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  TreatmentTypeId,
  FarmId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { TreatmentCategory } from './Treatment';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TreatmentTypeProps {
  readonly farmId: FarmId | null;
  readonly name: string;
  readonly category: TreatmentCategory;
  readonly icon: string;
  readonly color: string;
  readonly requiresProduct: boolean;
  readonly requiresDosage: boolean;
  readonly requiresSorCompliance: boolean;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly isCustom: boolean;
  readonly createdAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class TreatmentType extends Entity<TreatmentTypeId> {
  private props: TreatmentTypeProps;

  private constructor(id: TreatmentTypeId, props: TreatmentTypeProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ------------------------------------------------

  static create(params: {
    id: TreatmentTypeId;
    farmId: FarmId | null;
    name: string;
    category: TreatmentCategory;
    icon: string;
    color: string;
    requiresProduct: boolean;
    requiresDosage: boolean;
    requiresSorCompliance?: boolean;
    sortOrder?: number;
    isCustom?: boolean;
  }): TreatmentType {
    const props: TreatmentTypeProps = {
      farmId: params.farmId,
      name: params.name,
      category: params.category,
      icon: params.icon,
      color: params.color,
      requiresProduct: params.requiresProduct,
      requiresDosage: params.requiresDosage,
      requiresSorCompliance: params.requiresSorCompliance ?? false,
      isActive: true,
      sortOrder: params.sortOrder ?? 0,
      isCustom: params.isCustom ?? (params.farmId !== null),
      createdAt: createTimestamp(),
    };

    return new TreatmentType(params.id, props);
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: TreatmentTypeId, props: TreatmentTypeProps): TreatmentType {
    return new TreatmentType(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get farmId(): FarmId | null { return this.props.farmId; }
  get name(): string { return this.props.name; }
  get category(): TreatmentCategory { return this.props.category; }
  get icon(): string { return this.props.icon; }
  get color(): string { return this.props.color; }
  get requiresProduct(): boolean { return this.props.requiresProduct; }
  get requiresDosage(): boolean { return this.props.requiresDosage; }
  get requiresSorCompliance(): boolean { return this.props.requiresSorCompliance; }
  get isActive(): boolean { return this.props.isActive; }
  get sortOrder(): number { return this.props.sortOrder; }
  get isCustom(): boolean { return this.props.isCustom; }
  get createdAt(): Timestamp { return this.props.createdAt; }

  // -- Commands -----------------------------------------------------------

  activate(): void {
    this.props = { ...this.props, isActive: true };
  }

  deactivate(): void {
    this.props = { ...this.props, isActive: false };
  }

  updateSortOrder(sortOrder: number): void {
    this.props = { ...this.props, sortOrder };
  }

  update(params: {
    name?: string;
    icon?: string;
    color?: string;
    requiresProduct?: boolean;
    requiresDosage?: boolean;
    requiresSorCompliance?: boolean;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      icon: params.icon ?? this.props.icon,
      color: params.color ?? this.props.color,
      requiresProduct: params.requiresProduct ?? this.props.requiresProduct,
      requiresDosage: params.requiresDosage ?? this.props.requiresDosage,
      requiresSorCompliance: params.requiresSorCompliance ?? this.props.requiresSorCompliance,
    };
  }
}
