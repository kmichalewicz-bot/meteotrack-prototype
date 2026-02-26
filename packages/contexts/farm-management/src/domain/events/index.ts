import type { Timestamp } from '@meteotrack/shared-kernel';
import type {
  FieldId,
  FarmId,
  AccountId,
  PlanId,
  CadastralParcelId,
  CropRotationEntryId,
  ManagementZoneId,
  InventoryItemId,
  InvoiceImportId,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Base Domain Event
// ---------------------------------------------------------------------------

export interface DomainEvent {
  readonly eventType: string;
  readonly occurredAt: Timestamp;
  readonly aggregateId: string;
}

// ---------------------------------------------------------------------------
// Shared enums used across events and commands
// ---------------------------------------------------------------------------

export type BoundarySource =
  | 'manual_draw'
  | 'gml_import'
  | 'lpis_sync'
  | 'geoportal'
  | 'satellite'
  | 'surveyor';

export type ManagementZoneType =
  | 'productivity'
  | 'soil_type'
  | 'elevation'
  | 'moisture'
  | 'custom';

// ---------------------------------------------------------------------------
// Field Events
// ---------------------------------------------------------------------------

export interface FieldCreated extends DomainEvent {
  readonly eventType: 'farm-management.field.created';
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
  readonly name: string;
  readonly boundarySource: BoundarySource | undefined;
}

export interface FieldBoundaryUpdated extends DomainEvent {
  readonly eventType: 'farm-management.field.boundary-updated';
  readonly fieldId: FieldId;
  readonly previousAreaHa: number;
  readonly newAreaHa: number;
  readonly source: BoundarySource;
}

export interface FieldDeleted extends DomainEvent {
  readonly eventType: 'farm-management.field.deleted';
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
}

export interface FieldAssignedToFarm extends DomainEvent {
  readonly eventType: 'farm-management.field.assigned-to-farm';
  readonly fieldId: FieldId;
  readonly previousFarmId: FarmId;
  readonly newFarmId: FarmId;
  readonly seasonYear: number;
}

// ---------------------------------------------------------------------------
// Crop Rotation Events
// ---------------------------------------------------------------------------

export interface CropRotationRecorded extends DomainEvent {
  readonly eventType: 'farm-management.crop-rotation.recorded';
  readonly fieldId: FieldId;
  readonly entryId: CropRotationEntryId;
  readonly cropName: string;
  readonly seasonYear: number;
}

// ---------------------------------------------------------------------------
// Farm Events
// ---------------------------------------------------------------------------

export interface FarmCreated extends DomainEvent {
  readonly eventType: 'farm-management.farm.created';
  readonly farmId: FarmId;
  readonly accountId: AccountId;
  readonly name: string;
  readonly producerCode: string | undefined;
}

// ---------------------------------------------------------------------------
// Cadastral Parcel Events
// ---------------------------------------------------------------------------

export interface CadastralParcelLinked extends DomainEvent {
  readonly eventType: 'farm-management.cadastral-parcel.linked';
  readonly fieldId: FieldId;
  readonly parcelId: CadastralParcelId;
  readonly fullNumber: string;
}

export interface CadastralParcelUnlinked extends DomainEvent {
  readonly eventType: 'farm-management.cadastral-parcel.unlinked';
  readonly fieldId: FieldId;
  readonly parcelId: CadastralParcelId;
}

// ---------------------------------------------------------------------------
// Management Zone Events
// ---------------------------------------------------------------------------

export interface ManagementZoneCreated extends DomainEvent {
  readonly eventType: 'farm-management.management-zone.created';
  readonly fieldId: FieldId;
  readonly zoneId: ManagementZoneId;
  readonly zoneType: ManagementZoneType;
}

// ---------------------------------------------------------------------------
// Billing Profile Events
// ---------------------------------------------------------------------------

export interface FarmBillingProfileUpdated extends DomainEvent {
  readonly eventType: 'farm-management.farm.billing_profile_updated';
  readonly farmId: FarmId;
  readonly billingType: 'company' | 'individual';
}

// ---------------------------------------------------------------------------
// Season Plan Events
// ---------------------------------------------------------------------------

export interface SeasonPlanSubmitted extends DomainEvent {
  readonly eventType: 'farm-management.season-plan.submitted';
  readonly planId: PlanId;
  readonly farmId: FarmId;
  readonly season: string;
  readonly submittedBy: string;
}

export interface SeasonPlanApproved extends DomainEvent {
  readonly eventType: 'farm-management.season-plan.approved';
  readonly planId: PlanId;
  readonly farmId: FarmId;
  readonly season: string;
  readonly approvedBy: string;
}

export interface SeasonPlanRejected extends DomainEvent {
  readonly eventType: 'farm-management.season-plan.rejected';
  readonly planId: PlanId;
  readonly farmId: FarmId;
  readonly season: string;
  readonly rejectedBy: string;
  readonly comment: string;
}

export interface SeasonPlanReverted extends DomainEvent {
  readonly eventType: 'farm-management.season-plan.reverted';
  readonly planId: PlanId;
  readonly farmId: FarmId;
  readonly season: string;
  readonly previousStatus: string;
  readonly reason: string;
  readonly revertedBy: string;
}

// ---------------------------------------------------------------------------
// Inventory Events
// ---------------------------------------------------------------------------

export interface StockUpdated extends DomainEvent {
  readonly eventType: 'farm-management.inventory.StockUpdated';
  readonly inventoryItemId: InventoryItemId;
  readonly farmId: FarmId;
  readonly productName: string;
  readonly direction: 'IN' | 'OUT';
  readonly quantity: number;
  readonly newQuantity: number;
  readonly cost: number;
}

export interface LowStockAlert extends DomainEvent {
  readonly eventType: 'farm-management.inventory.LowStockAlert';
  readonly inventoryItemId: InventoryItemId;
  readonly farmId: FarmId;
  readonly productName: string;
  readonly currentQuantity: number;
  readonly threshold: number;
}

export interface ProductExpiring extends DomainEvent {
  readonly eventType: 'farm-management.inventory.ProductExpiring';
  readonly inventoryItemId: InventoryItemId;
  readonly farmId: FarmId;
  readonly productName: string;
  readonly expiryDate: string;
}

export interface StocktakeCompleted extends DomainEvent {
  readonly eventType: 'farm-management.inventory.StocktakeCompleted';
  readonly farmId: FarmId;
  readonly adjustments: ReadonlyArray<{
    readonly inventoryItemId: string;
    readonly productName: string;
    readonly previousQuantity: number;
    readonly newQuantity: number;
  }>;
}

export interface InvoiceProcessed extends DomainEvent {
  readonly eventType: 'farm-management.inventory.InvoiceProcessed';
  readonly farmId: FarmId;
  readonly invoiceId: InvoiceImportId;
  readonly itemCount: number;
  readonly totalCost: number;
}

// ---------------------------------------------------------------------------
// Treatment Events
// ---------------------------------------------------------------------------

export interface TreatmentCreated extends DomainEvent {
  readonly eventType: 'farm-management.treatment.created';
  readonly treatmentId: import('@meteotrack/shared-kernel').TreatmentId;
  readonly farmId: FarmId;
  readonly category: string;
  readonly treatmentTypeName: string;
  readonly fieldIds: ReadonlyArray<import('@meteotrack/shared-kernel').FieldId>;
}

export interface TreatmentStarted extends DomainEvent {
  readonly eventType: 'farm-management.treatment.started';
  readonly treatmentId: import('@meteotrack/shared-kernel').TreatmentId;
  readonly farmId: FarmId;
  readonly fieldIds: ReadonlyArray<import('@meteotrack/shared-kernel').FieldId>;
}

export interface TreatmentCompleted extends DomainEvent {
  readonly eventType: 'farm-management.treatment.completed';
  readonly treatmentId: import('@meteotrack/shared-kernel').TreatmentId;
  readonly farmId: FarmId;
  readonly fieldIds: ReadonlyArray<import('@meteotrack/shared-kernel').FieldId>;
  readonly products: ReadonlyArray<{
    readonly inventoryItemId: InventoryItemId;
    readonly productName: string;
    readonly category: string;
    readonly dosageUnit: string;
    readonly totalQuantity: number;
    readonly unitCost: number;
    readonly totalCost: number;
  }>;
  readonly totalCost: number;
}

export interface TreatmentCancelled extends DomainEvent {
  readonly eventType: 'farm-management.treatment.cancelled';
  readonly treatmentId: import('@meteotrack/shared-kernel').TreatmentId;
  readonly farmId: FarmId;
}

export interface TreatmentProductAdded extends DomainEvent {
  readonly eventType: 'farm-management.treatment.product-added';
  readonly treatmentId: import('@meteotrack/shared-kernel').TreatmentId;
  readonly productName: string;
  readonly inventoryItemId: InventoryItemId;
  readonly totalQuantity: number;
}

// ---------------------------------------------------------------------------
// Union type for all farm-management domain events
// ---------------------------------------------------------------------------

export type FarmManagementDomainEvent =
  | FieldCreated
  | FieldBoundaryUpdated
  | FieldDeleted
  | FieldAssignedToFarm
  | CropRotationRecorded
  | FarmCreated
  | FarmBillingProfileUpdated
  | CadastralParcelLinked
  | CadastralParcelUnlinked
  | ManagementZoneCreated
  | SeasonPlanSubmitted
  | SeasonPlanApproved
  | SeasonPlanRejected
  | SeasonPlanReverted
  | StockUpdated
  | LowStockAlert
  | ProductExpiring
  | StocktakeCompleted
  | InvoiceProcessed
  | TreatmentCreated
  | TreatmentStarted
  | TreatmentCompleted
  | TreatmentCancelled
  | TreatmentProductAdded;
