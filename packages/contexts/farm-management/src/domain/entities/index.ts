// Aggregate Roots
export { Field } from './Field';
export type {
  FieldProps,
  FieldStatus,
  FormalDesignation,
  SoilCategory,
} from './Field';
export type { BoundarySource } from './Field';

export { Farm } from './Farm';
export type { FarmProps, FarmStatus } from './Farm';

// Entities
export { CadastralParcel } from './CadastralParcel';
export type { CadastralParcelProps, UldkUpdateData } from './CadastralParcel';

export { FieldFarmAssignment } from './FieldFarmAssignment';
export type { FieldFarmAssignmentProps } from './FieldFarmAssignment';

export { CropRotationEntry } from './CropRotationEntry';
export type { CropRotationEntryProps, SeasonType } from './CropRotationEntry';

export { BoundaryRevision } from './BoundaryRevision';
export type { BoundaryRevisionProps } from './BoundaryRevision';

export { ManagementZone } from './ManagementZone';
export type { ManagementZoneProps } from './ManagementZone';

// Season Plan
export { SeasonPlan } from './SeasonPlan';
export type { SeasonPlanProps, SeasonPlanStatus } from './SeasonPlan';

// Crop Catalog Config
export type {
  CropTypeConfig,
  CropVarietyConfig,
  CropGroup,
} from './CropCatalogConfig';

// COBORU Recommendations
export type {
  CoborVarietyRating,
  CoborRegionalRecommendation,
} from './CoborRecommendation';

// Inventory
export { InventoryItem } from './InventoryItem';
export type {
  InventoryItemProps,
  ProductCategory,
  MeasureUnit,
} from './InventoryItem';

export { StockMovement } from './StockMovement';
export type {
  StockMovementProps,
  StockMovementType,
  StockMovementDirection,
  StockMovementSourceType,
} from './StockMovement';

export { StorageLocation } from './StorageLocation';
export type {
  StorageLocationProps,
  StorageLocationType,
  FuelType,
  GeoPoint,
} from './StorageLocation';

export { Refueling } from './Refueling';
export type { RefuelingProps, MeterUnit } from './Refueling';

// Treatment
export { Treatment } from './Treatment';
export type {
  TreatmentProps,
  TreatmentStatus,
  TreatmentCategory,
  TreatmentProduct,
  WeatherSnapshot,
} from './Treatment';

export { TreatmentType } from './TreatmentType';
export type { TreatmentTypeProps } from './TreatmentType';

export { TreatmentTemplate } from './TreatmentTemplate';
export type {
  TreatmentTemplateProps,
  TemplateProduct,
} from './TreatmentTemplate';
