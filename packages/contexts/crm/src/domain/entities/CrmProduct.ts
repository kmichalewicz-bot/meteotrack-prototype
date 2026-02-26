import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  CrmProductId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CrmProductCategory =
  | 'soil_analysis'
  | 'precision_service'
  | 'pathogen_analysis'
  | 'consulting'
  | 'logistics'
  | 'soil_supplement'
  | 'equipment'
  | 'bundle'
  | 'subscription';

export type CrmServiceType =
  | 'proby_glebowe'
  | 'proby_sadownicze'
  | 'proby_ogrodnicze'
  | 'pobor_prob'
  | 'integracja_jd'
  | 'skanowanie'
  | 'mapy_vra'
  | 'ndvi'
  | 'patogen'
  | 'doradztwo'
  | 'dojazd'
  | 'doplata_badanie'
  | 'inne';

export type PricingModel =
  | 'per_hectare'
  | 'flat'
  | 'per_unit'
  | 'tiered'
  | 'subscription';

export type CostComponentType =
  | 'lab'
  | 'logistics'
  | 'sampling'
  | 'processing'
  | 'partner'
  | 'other';

export type SeasonAvailability =
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'all_year';

export interface CostComponentProps {
  readonly type: CostComponentType;
  readonly name: string;
  readonly costPerUnit: number;
  readonly unit: string;
  readonly externalPartnerId: string | null;
  readonly notes: string | null;
}

export interface PriceTierProps {
  readonly minHa: number;
  readonly maxHa: number;
  readonly pricePerHa: number;
}

export interface CrmProductProps {
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly category: CrmProductCategory;
  readonly pricingModel: PricingModel;
  readonly basePrice: number;
  readonly priceUnit: string;
  readonly currency: 'PLN';
  readonly vatRate: number;
  readonly costComponents: CostComponentProps[];
  readonly totalCostPerUnit: number | null;
  readonly marginPercent: number | null;
  readonly tiers: PriceTierProps[];
  readonly seasonalAvailability: SeasonAvailability[];
  readonly applicableCrops: string[];
  readonly sku: string | null;
  readonly serviceType: CrmServiceType | null;
  readonly turnaroundDays: number | null;
  readonly isPerHa: boolean;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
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
    aggregateType: 'CrmProduct',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

function computeTotalCost(components: CostComponentProps[]): number | null {
  if (components.length === 0) return null;
  return components.reduce((sum, c) => sum + c.costPerUnit, 0);
}

function computeMarginPercent(
  basePrice: number,
  totalCost: number | null,
): number | null {
  if (totalCost === null || basePrice === 0) return null;
  return ((basePrice - totalCost) / basePrice) * 100;
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class CrmProduct extends AggregateRoot<CrmProductId> {
  private props: CrmProductProps;

  private constructor(id: CrmProductId, props: CrmProductProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: CrmProductId;
    name: string;
    shortName: string;
    description: string;
    category: CrmProductCategory;
    pricingModel: PricingModel;
    basePrice: number;
    priceUnit: string;
    vatRate: number;
    costComponents?: CostComponentProps[];
    tiers?: PriceTierProps[];
    seasonalAvailability?: SeasonAvailability[];
    applicableCrops?: string[];
    sku?: string | null;
    serviceType?: CrmServiceType | null;
    turnaroundDays?: number | null;
    isPerHa?: boolean;
    sortOrder?: number;
  }): CrmProduct {
    const now = createTimestamp();
    const components = params.costComponents ?? [];
    const totalCost = computeTotalCost(components);

    const props: CrmProductProps = {
      name: params.name,
      shortName: params.shortName,
      description: params.description,
      category: params.category,
      pricingModel: params.pricingModel,
      basePrice: params.basePrice,
      priceUnit: params.priceUnit,
      currency: 'PLN',
      vatRate: params.vatRate,
      costComponents: components,
      totalCostPerUnit: totalCost,
      marginPercent: computeMarginPercent(params.basePrice, totalCost),
      tiers: params.tiers ?? [],
      seasonalAvailability: params.seasonalAvailability ?? [],
      applicableCrops: params.applicableCrops ?? [],
      sku: params.sku ?? null,
      serviceType: params.serviceType ?? null,
      turnaroundDays: params.turnaroundDays ?? null,
      isPerHa: params.isPerHa ?? false,
      isActive: true,
      sortOrder: params.sortOrder ?? 0,
      createdAt: now,
      updatedAt: now,
    };

    const product = new CrmProduct(params.id, props);

    product.addDomainEvent({
      ...makeEventBase('crm.product.created', params.id as string),
      productId: params.id,
      name: params.name,
      category: params.category,
    });

    return product;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: CrmProductId, props: CrmProductProps): CrmProduct {
    return new CrmProduct(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get name(): string { return this.props.name; }
  get shortName(): string { return this.props.shortName; }
  get description(): string { return this.props.description; }
  get category(): CrmProductCategory { return this.props.category; }
  get pricingModel(): PricingModel { return this.props.pricingModel; }
  get basePrice(): number { return this.props.basePrice; }
  get priceUnit(): string { return this.props.priceUnit; }
  get currency(): 'PLN' { return this.props.currency; }
  get vatRate(): number { return this.props.vatRate; }
  get costComponents(): CostComponentProps[] { return this.props.costComponents; }
  get totalCostPerUnit(): number | null { return this.props.totalCostPerUnit; }
  get marginPercent(): number | null { return this.props.marginPercent; }
  get tiers(): PriceTierProps[] { return this.props.tiers; }
  get seasonalAvailability(): SeasonAvailability[] { return this.props.seasonalAvailability; }
  get applicableCrops(): string[] { return this.props.applicableCrops; }
  get sku(): string | null { return this.props.sku; }
  get serviceType(): CrmServiceType | null { return this.props.serviceType; }
  get turnaroundDays(): number | null { return this.props.turnaroundDays; }
  get isPerHa(): boolean { return this.props.isPerHa; }
  get isActive(): boolean { return this.props.isActive; }
  get sortOrder(): number { return this.props.sortOrder; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    name?: string;
    shortName?: string;
    description?: string;
    category?: CrmProductCategory;
    serviceType?: CrmServiceType | null;
    isPerHa?: boolean;
    seasonalAvailability?: SeasonAvailability[];
    applicableCrops?: string[];
    sortOrder?: number;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      shortName: params.shortName ?? this.props.shortName,
      description: params.description ?? this.props.description,
      category: params.category ?? this.props.category,
      serviceType: params.serviceType !== undefined ? params.serviceType : this.props.serviceType,
      isPerHa: params.isPerHa ?? this.props.isPerHa,
      seasonalAvailability: params.seasonalAvailability ?? this.props.seasonalAvailability,
      applicableCrops: params.applicableCrops ?? this.props.applicableCrops,
      sortOrder: params.sortOrder ?? this.props.sortOrder,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.product.updated', this.id as string),
      productId: this.id,
    });
  }

  updatePricing(params: {
    pricingModel?: PricingModel;
    basePrice?: number;
    priceUnit?: string;
    vatRate?: number;
    tiers?: PriceTierProps[];
  }): void {
    const newBasePrice = params.basePrice ?? this.props.basePrice;
    const totalCost = this.props.totalCostPerUnit;

    this.props = {
      ...this.props,
      pricingModel: params.pricingModel ?? this.props.pricingModel,
      basePrice: newBasePrice,
      priceUnit: params.priceUnit ?? this.props.priceUnit,
      vatRate: params.vatRate ?? this.props.vatRate,
      tiers: params.tiers ?? this.props.tiers,
      marginPercent: computeMarginPercent(newBasePrice, totalCost),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.product.pricing_updated', this.id as string),
      productId: this.id,
      basePrice: newBasePrice,
    });
  }

  addCostComponent(component: CostComponentProps): void {
    const newComponents = [...this.props.costComponents, component];
    const totalCost = computeTotalCost(newComponents);

    this.props = {
      ...this.props,
      costComponents: newComponents,
      totalCostPerUnit: totalCost,
      marginPercent: computeMarginPercent(this.props.basePrice, totalCost),
      updatedAt: createTimestamp(),
    };
  }

  removeCostComponent(componentName: string): void {
    const newComponents = this.props.costComponents.filter(
      (c) => c.name !== componentName,
    );
    const totalCost = computeTotalCost(newComponents);

    this.props = {
      ...this.props,
      costComponents: newComponents,
      totalCostPerUnit: totalCost,
      marginPercent: computeMarginPercent(this.props.basePrice, totalCost),
      updatedAt: createTimestamp(),
    };
  }

  updateCostComponent(
    componentName: string,
    updates: Partial<CostComponentProps>,
  ): void {
    const newComponents = this.props.costComponents.map((c) =>
      c.name === componentName ? { ...c, ...updates } : c,
    );
    const totalCost = computeTotalCost(newComponents);

    this.props = {
      ...this.props,
      costComponents: newComponents,
      totalCostPerUnit: totalCost,
      marginPercent: computeMarginPercent(this.props.basePrice, totalCost),
      updatedAt: createTimestamp(),
    };
  }

  deactivate(): void {
    this.props = {
      ...this.props,
      isActive: false,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.product.deactivated', this.id as string),
      productId: this.id,
    });
  }

  activate(): void {
    this.props = {
      ...this.props,
      isActive: true,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.product.activated', this.id as string),
      productId: this.id,
    });
  }
}
