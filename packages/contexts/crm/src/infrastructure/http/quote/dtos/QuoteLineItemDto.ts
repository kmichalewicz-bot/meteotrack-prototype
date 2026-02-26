// DTO-specific LineItem type (uses string for productId, not branded CrmProductId)
export interface QuoteLineItemDto {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly description: string;
  readonly farmName: string | null;
  readonly quantity: number;
  readonly quantityUnit: string;
  readonly unitPriceNet: number;
  readonly unitCost: number | null;
  readonly discountPercent: number;
  readonly discountAmount: number;
  readonly totalNet: number;
  readonly totalCost: number | null;
  readonly marginNet: number | null;
  readonly vatRate: number;
  readonly vatAmount: number;
  readonly totalGross: number;
  readonly sortOrder: number;
}

// Zone-based field scope DTOs

export interface QuoteZoneProductDto {
  readonly productId: string;
  readonly productName: string;
  readonly serviceType: string | null;
  readonly isPerHa: boolean;
  readonly quantity: number;
  readonly unit: string;
  readonly unitPrice: number;
  readonly discountPercent: number;
  readonly discountType: 'percentage' | 'fixed' | 'none';
  readonly discountValue: number;
  readonly discountAmount: number;
  readonly vatRate: number;
  readonly lineNet: number;
  readonly lineVat: number;
  readonly lineGross: number;
}

export interface QuoteZoneItemDto {
  readonly zoneId: string | null;
  readonly zoneName: string;
  readonly zoneAreaHa: number;
  readonly zoneIndex: number;
  readonly soilType: string | null;
  readonly products: QuoteZoneProductDto[];
}

export interface QuoteFieldScopeDto {
  readonly fieldId: string | null;
  readonly fieldName: string;
  readonly areaHa: number;
  readonly zones: QuoteZoneItemDto[];
  readonly subtotalNet: number;
  readonly subtotalVat: number;
  readonly subtotalGross: number;
}

export interface PaymentInstallmentDto {
  readonly name: string;
  readonly dueDate: any;
  readonly amount: number;
  readonly sortOrder: number;
}

// Public view - no cost/margin fields
export interface QuoteLineItemPublicDto {
  readonly id: string;
  readonly productName: string;
  readonly description: string;
  readonly farmName: string | null;
  readonly quantity: number;
  readonly quantityUnit: string;
  readonly unitPriceNet: number;
  readonly discountPercent: number;
  readonly discountAmount: number;
  readonly totalNet: number;
  readonly vatRate: number;
  readonly vatAmount: number;
  readonly totalGross: number;
  readonly sortOrder: number;
}
