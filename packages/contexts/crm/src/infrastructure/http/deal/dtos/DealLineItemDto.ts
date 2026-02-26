// DTO-specific LineItem type (uses string for productId, not branded CrmProductId)
export interface DealLineItemDto {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly farmName: string | null;
  readonly farmHectares: number | null;
  readonly quantity: number;
  readonly quantityUnit: string;
  readonly unitPrice: number;
  readonly unitCost: number | null;
  readonly discountPercent: number;
  readonly totalNet: number;
  readonly totalCost: number | null;
  readonly marginNet: number | null;
  readonly sortOrder: number;
}
