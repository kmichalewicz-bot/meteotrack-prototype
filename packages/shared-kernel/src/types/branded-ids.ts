declare const __brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [__brand]: B };

export type UserId = Brand<string, 'UserId'>;
export type FarmId = Brand<string, 'FarmId'>;
export type FieldId = Brand<string, 'FieldId'>;
export type SampleId = Brand<string, 'SampleId'>;
export type LabOrderId = Brand<string, 'LabOrderId'>;
export type PlanId = Brand<string, 'PlanId'>;
export type OrderId = Brand<string, 'OrderId'>;
export type SessionId = Brand<string, 'SessionId'>;
export type AccountId = Brand<string, 'AccountId'>;
export type ManagementZoneId = Brand<string, 'ManagementZoneId'>;
export type CropRotationEntryId = Brand<string, 'CropRotationEntryId'>;
export type BoundaryRevisionId = Brand<string, 'BoundaryRevisionId'>;
export type LpisParcelId = Brand<string, 'LpisParcelId'>;
export type CadastralParcelId = Brand<string, 'CadastralParcelId'>;
export type FieldFarmAssignmentId = Brand<string, 'FieldFarmAssignmentId'>;
export type ProducerCode = Brand<string, 'ProducerCode'>;

export function createUserId(id: string): UserId { return id as UserId; }
export function createFarmId(id: string): FarmId { return id as FarmId; }
export function createFieldId(id: string): FieldId { return id as FieldId; }
export function createSampleId(id: string): SampleId { return id as SampleId; }
export function createLabOrderId(id: string): LabOrderId { return id as LabOrderId; }
export function createPlanId(id: string): PlanId { return id as PlanId; }
export function createOrderId(id: string): OrderId { return id as OrderId; }
export function createSessionId(id: string): SessionId { return id as SessionId; }
export function createAccountId(id: string): AccountId { return id as AccountId; }
export function createManagementZoneId(id: string): ManagementZoneId { return id as ManagementZoneId; }
export function createCropRotationEntryId(id: string): CropRotationEntryId { return id as CropRotationEntryId; }
export function createBoundaryRevisionId(id: string): BoundaryRevisionId { return id as BoundaryRevisionId; }
export function createLpisParcelId(id: string): LpisParcelId { return id as LpisParcelId; }
export function createCadastralParcelId(id: string): CadastralParcelId { return id as CadastralParcelId; }
export function createFieldFarmAssignmentId(id: string): FieldFarmAssignmentId { return id as FieldFarmAssignmentId; }
export function createProducerCode(id: string): ProducerCode { return id as ProducerCode; }

export type InventoryItemId = Brand<string, 'InventoryItemId'>;
export type StockMovementId = Brand<string, 'StockMovementId'>;
export type StorageLocationId = Brand<string, 'StorageLocationId'>;
export type RefuelingId = Brand<string, 'RefuelingId'>;
export type InvoiceImportId = Brand<string, 'InvoiceImportId'>;
export type ProductId = Brand<string, 'ProductId'>;

export function createInventoryItemId(id: string): InventoryItemId { return id as InventoryItemId; }
export function createStockMovementId(id: string): StockMovementId { return id as StockMovementId; }
export function createStorageLocationId(id: string): StorageLocationId { return id as StorageLocationId; }
export function createRefuelingId(id: string): RefuelingId { return id as RefuelingId; }
export function createInvoiceImportId(id: string): InvoiceImportId { return id as InvoiceImportId; }
export function createProductId(id: string): ProductId { return id as ProductId; }

// Treatment Context (farm-management)
export type TreatmentId = Brand<string, 'TreatmentId'>;
export type TreatmentTypeId = Brand<string, 'TreatmentTypeId'>;
export type TreatmentTemplateId = Brand<string, 'TreatmentTemplateId'>;

export function createTreatmentId(id: string): TreatmentId { return id as TreatmentId; }
export function createTreatmentTypeId(id: string): TreatmentTypeId { return id as TreatmentTypeId; }
export function createTreatmentTemplateId(id: string): TreatmentTemplateId { return id as TreatmentTemplateId; }

// CRM Context
export type ContactId = Brand<string, 'ContactId'>;
export type CompanyId = Brand<string, 'CompanyId'>;
export type DealId = Brand<string, 'DealId'>;
export type CrmProductId = Brand<string, 'CrmProductId'>;
export type QuoteId = Brand<string, 'QuoteId'>;
export type ActivityId = Brand<string, 'ActivityId'>;
export type PipelineId = Brand<string, 'PipelineId'>;
export type PipelineStageId = Brand<string, 'PipelineStageId'>;
export type LeadId = Brand<string, 'LeadId'>;
export type ConversationId = Brand<string, 'ConversationId'>;
export type CampaignId = Brand<string, 'CampaignId'>;
export type ProjectId = Brand<string, 'ProjectId'>;

export function createContactId(id: string): ContactId { return id as ContactId; }
export function createCompanyId(id: string): CompanyId { return id as CompanyId; }
export function createDealId(id: string): DealId { return id as DealId; }
export function createCrmProductId(id: string): CrmProductId { return id as CrmProductId; }
export function createQuoteId(id: string): QuoteId { return id as QuoteId; }
export function createActivityId(id: string): ActivityId { return id as ActivityId; }
export function createPipelineId(id: string): PipelineId { return id as PipelineId; }
export function createPipelineStageId(id: string): PipelineStageId { return id as PipelineStageId; }
export function createLeadId(id: string): LeadId { return id as LeadId; }
export function createConversationId(id: string): ConversationId { return id as ConversationId; }
export function createCampaignId(id: string): CampaignId { return id as CampaignId; }
export function createProjectId(id: string): ProjectId { return id as ProjectId; }

// Communication Context
export type CallSessionId = Brand<string, 'CallSessionId'>;
export type MessageId = Brand<string, 'MessageId'>;
export type TemplateId = Brand<string, 'TemplateId'>;
export type CampaignStepId = Brand<string, 'CampaignStepId'>;
export type CampaignEnrollmentId = Brand<string, 'CampaignEnrollmentId'>;

export function createCallSessionId(id: string): CallSessionId { return id as CallSessionId; }
export function createMessageId(id: string): MessageId { return id as MessageId; }
export function createTemplateId(id: string): TemplateId { return id as TemplateId; }
export function createCampaignStepId(id: string): CampaignStepId { return id as CampaignStepId; }
export function createCampaignEnrollmentId(id: string): CampaignEnrollmentId { return id as CampaignEnrollmentId; }

// Soil Intelligence Context
export type SoilAnalysisId = Brand<string, 'SoilAnalysisId'>;
export type SamplePointId = Brand<string, 'SamplePointId'>;
export type CecZoneId = Brand<string, 'CecZoneId'>;
export type DegradationWarningId = Brand<string, 'DegradationWarningId'>;
export type RecoveryPlanId = Brand<string, 'RecoveryPlanId'>;
export type OptimizationScenarioId = Brand<string, 'OptimizationScenarioId'>;
export type NarrativeInsightId = Brand<string, 'NarrativeInsightId'>;

export function createSoilAnalysisId(id: string): SoilAnalysisId { return id as SoilAnalysisId; }
export function createSamplePointId(id: string): SamplePointId { return id as SamplePointId; }
export function createCecZoneId(id: string): CecZoneId { return id as CecZoneId; }
export function createDegradationWarningId(id: string): DegradationWarningId { return id as DegradationWarningId; }
export function createRecoveryPlanId(id: string): RecoveryPlanId { return id as RecoveryPlanId; }
export function createOptimizationScenarioId(id: string): OptimizationScenarioId { return id as OptimizationScenarioId; }
export function createNarrativeInsightId(id: string): NarrativeInsightId { return id as NarrativeInsightId; }
