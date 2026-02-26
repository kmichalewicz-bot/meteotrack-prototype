/**
 * @meteotrack/ctx-farm-management
 *
 * Fields, farms, crops, cadastral parcels bounded context.
 *
 * This context follows DDD hexagonal architecture:
 * - domain/     Pure business logic, entities, value objects, ports
 * - application/ Use cases (command & query handlers)
 * - infrastructure/ Adapters (Firestore, external APIs, Cloud Functions)
 */

// Domain - Entities
export {
  Field,
  Farm,
  CadastralParcel,
  FieldFarmAssignment,
  CropRotationEntry,
  BoundaryRevision,
  ManagementZone,
  SeasonPlan,
  InventoryItem,
  StockMovement,
  StorageLocation,
  Refueling,
  Treatment,
  TreatmentType,
  TreatmentTemplate,
} from './domain/entities';

export type {
  FieldProps,
  FieldStatus,
  FormalDesignation,
  SoilCategory,
  FarmProps,
  FarmStatus,
  CadastralParcelProps,
  FieldFarmAssignmentProps,
  CropRotationEntryProps,
  SeasonType,
  BoundaryRevisionProps,
  ManagementZoneProps,
  SeasonPlanProps,
  SeasonPlanStatus,
  CropTypeConfig,
  CropVarietyConfig,
  CropGroup,
  CoborVarietyRating,
  CoborRegionalRecommendation,
  InventoryItemProps,
  ProductCategory,
  MeasureUnit,
  StockMovementProps,
  StockMovementType,
  StockMovementDirection,
  StockMovementSourceType,
  StorageLocationProps,
  StorageLocationType,
  FuelType,
  GeoPoint,
  RefuelingProps,
  MeterUnit,
  TreatmentProps,
  TreatmentStatus,
  TreatmentCategory,
  TreatmentProduct,
  WeatherSnapshot,
  TreatmentTypeProps,
  TreatmentTemplateProps,
  TemplateProduct,
} from './domain/entities';

// Domain - Value Objects
export {
  FieldName,
  FieldArea,
  FieldBoundary,
  CropName,
  DisplayColor,
  ProducerCodeVO,
  CadastralNumber,
  FormalDesignation as FormalDesignationVO,
} from './domain/value-objects';

// Domain - Events
export type {
  FarmManagementDomainEvent,
  FieldCreated,
  FieldBoundaryUpdated,
  FieldDeleted,
  FieldAssignedToFarm,
  CropRotationRecorded,
  FarmCreated,
  CadastralParcelLinked,
  CadastralParcelUnlinked,
  ManagementZoneCreated,
  BoundarySource,
  ManagementZoneType,
  SeasonPlanSubmitted,
  SeasonPlanApproved,
  SeasonPlanRejected,
  SeasonPlanReverted,
  StockUpdated,
  LowStockAlert,
  ProductExpiring,
  StocktakeCompleted,
  InvoiceProcessed,
  TreatmentCreated,
  TreatmentStarted,
  TreatmentCompleted,
  TreatmentCancelled,
  TreatmentProductAdded,
} from './domain/events';

// Domain - Errors
export {
  FieldNotFoundError,
  InvalidBoundaryError,
  FreemiumLimitError,
  FieldAlreadyExistsError,
  FarmNotFoundError,
  InvalidProducerCodeError,
  CadastralParcelNotFoundError,
  CadastralParcelConflictError,
  GmlParseError,
  FileImportError,
  CoordinateConversionError,
  SeasonPlanNotFoundError,
  InvalidSeasonPlanTransitionError,
  SeasonPlanNotEditableError,
  InventoryItemNotFoundError,
  StorageLocationNotFoundError,
  InsufficientStockError,
  InvalidQuantityError,
  ProductNotFoundError,
  TreatmentNotFoundError,
  InvalidTreatmentTransitionError,
  TreatmentNotEditableError,
  TreatmentTypeNotFoundError,
  TreatmentTemplateNotFoundError,
  MissingRequiredSorFieldError,
} from './domain/errors';

// Domain - Ports (driven)
export type {
  FieldRepository,
  FarmRepository,
  CadastralParcelRepository,
  FieldFarmAssignmentRepository,
  CropRotationRepository,
  BoundaryRevisionRepository,
  LpisDataProvider,
  LpisParcel,
  UldkDataProvider,
  UldkParcel,
  UldkVoivodeship,
  UldkCounty,
  UldkMunicipality,
  UldkObreb,
  EventPublisherPort,
  SeasonPlanRepository,
  CropCatalogRepository,
  InventoryRepository,
  StockMovementRepository,
  StorageLocationRepository,
  RefuelingRepository,
  TreatmentRepository,
  TreatmentTypeRepository,
  TreatmentTemplateRepository,
} from './domain/ports/driven';

// ============================================================================
// Application - Commands
// ============================================================================

export {
  CreateFieldHandler,
  UpdateFieldBoundaryHandler,
  DeleteFieldHandler,
  AssignFieldToFarmHandler,
  RecordCropRotationHandler,
  CreateFarmHandler,
  DeleteFarmHandler,
  ImportFieldsFromGmlHandler,
  CreateTreatmentHandler,
  AddProductToTreatmentHandler,
  StartTreatmentHandler,
  CompleteTreatmentHandler,
  CancelTreatmentHandler,
  CreateTreatmentTypeHandler,
} from './application/commands';

export type {
  CreateFieldCommand,
  CreateFieldResult,
  UpdateFieldBoundaryCommand,
  DeleteFieldCommand,
  AssignFieldToFarmCommand,
  RecordCropRotationCommand,
  RecordCropRotationResult,
  CreateFarmCommand,
  CreateFarmResult,
  DeleteFarmCommand,
  ImportFieldsFromGmlCommand,
  ImportFieldsFromGmlResult,
  CreateTreatmentCommand,
  CreateTreatmentResult,
  AddProductToTreatmentCommand,
  AddProductToTreatmentResult,
  StartTreatmentCommand,
  CompleteTreatmentCommand,
  CancelTreatmentCommand,
  CreateTreatmentTypeCommand,
  CreateTreatmentTypeResult,
} from './application/commands';

// Application - Queries
export {
  ListFieldsByFarmHandler,
  GetFieldDetailHandler,
  ListFarmsHandler,
  GetTreatmentDashboardHandler,
  ListTreatmentTypesHandler,
  GetTreatmentsByFieldHandler,
} from './application/queries';

export type {
  ListFieldsByFarmQuery,
  FieldListItem,
  GetFieldDetailQuery,
  FieldDetailResult,
  ListFarmsQuery,
  FarmListItem,
  ParseGmlFileQuery,
  ParseGmlFileResult,
  ParsedGmlField,
  GetTreatmentDashboardQuery,
  TreatmentListItemDto,
  TreatmentStatusSummary,
  TreatmentCategorySummary,
  TreatmentDashboardDto,
  ListTreatmentTypesQuery,
  TreatmentTypeDto,
  GetTreatmentsByFieldQuery,
  FieldTreatmentDto,
} from './application/queries';

// Application - FreemiumGuard
export { FreemiumGuard, DEFAULT_FREEMIUM_LIMITS } from './application/FreemiumGuard';
export type { FreemiumLimits } from './application/FreemiumGuard';

// ============================================================================
// Infrastructure - Persistence
// ============================================================================

export {
  FirestoreFieldRepository,
  FirestoreFarmRepository,
  FirestoreCadastralParcelRepository,
  FirestoreFieldFarmAssignmentRepository,
  FirestoreCropRotationRepository,
  FirestoreBoundaryRevisionRepository,
  FirestoreSeasonPlanRepository,
  FirestoreCropCatalogRepository,
  FirestoreInventoryRepository,
  FirestoreStockMovementRepository,
  FirestoreStorageLocationRepository,
  FirestoreRefuelingRepository,
  FirestoreTreatmentRepository,
  FirestoreTreatmentTypeRepository,
  FirestoreTreatmentTemplateRepository,
} from './infrastructure/persistence';

// Infrastructure - Messaging
export { FirestoreEventPublisher } from './infrastructure/messaging/FirestoreEventPublisher';
export { TreatmentEventHandler } from './infrastructure/messaging/TreatmentEventHandler';

// ============================================================================
// Infrastructure - Cloud Functions (HTTP)
// ============================================================================

// Infrastructure - External (GML Parser, coordinate converter)
export {
  parseGmlFilename,
  detectGmlType,
  toWgs84,
  toEpsg2180,
  coordsToWgs84Polygon,
  centroidFromPolygon,
  areaHectaresFromEpsg2180,
} from './infrastructure/external';

export type {
  GmlImportResult,
  GmlDzialkaReferencyjna,
  GmlUprawa,
  GmlEkoschemat,
  GmlFilenameMeta,
  GmlType,
} from './infrastructure/external';

// Infrastructure - External (KSeF)
export { KsefClient } from './infrastructure/external/ksefClient';
export type { KsefConfig, KsefInvoiceHeader, KsefInvoiceLine, KsefParsedInvoice } from './infrastructure/external/ksefClient';

export {
  createField,
  updateFieldBoundary,
  updateFieldDetails,
  deleteField,
  listFields,
  getFieldDetail,
  getFreemiumUsage,
  createFarm,
  updateFarm,
  deleteFarm,
  listFarms,
  assignFieldToFarm,
  recordCropRotation,
  importFieldsFromGml,
  parseGmlFile,
  updateFarmBillingProfile,
  getSeasonPlan,
  submitSeasonPlanForReview,
  approveSeasonPlan,
  rejectSeasonPlan,
  activateSeasonPlan,
  completeSeasonPlan,
  listPendingReviews,
  revertSeasonPlanToDraft,
  removeFieldFromSeasonPlan,
  listCropTypes,
  saveCropType,
  deleteCropType,
  listCropCatalogVersions,
  createCropCatalogVersion,
  rollbackCropCatalogVersion,
  syncCropCatalogFromCoboru,
  getInventory,
  addStock,
  removeStock,
  getStockMovements,
  getStorageLocations,
  getRefuelings,
  logRefueling,
  seedInventoryData,
  createFuelTank,
  updateFuelTank,
  archiveFuelTank,
  restoreFuelTank,
  getFuelTankHistory,
  createStorageLocation,
  updateStorageLocation,
  archiveStorageLocation,
  updateInventoryItem,
  createInvoice,
  getInvoices,
  approveInvoice,
  rejectInvoice,
  saveKsefConfig,
  getKsefConfig,
  syncKsef,
  ocrInvoice,
  createTreatment,
  addTreatmentProduct,
  startTreatment,
  completeTreatment,
  cancelTreatment,
  getTreatmentDashboard,
  listTreatmentTypes,
  createTreatmentType,
  getTreatmentsByField,
  listFarmMembers,
  inviteFarmMember,
  removeFarmMember,
  changeFarmMemberRole,
  cancelFarmInvitation,
  acceptFarmInvitation,
  onFieldCreated,
  onFieldUpdated,
  onFieldDeleted,
  onFarmDeleted,
} from './infrastructure/http';
