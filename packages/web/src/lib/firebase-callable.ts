import { getFunctions, httpsCallable as _rawHttpsCallable, connectFunctionsEmulator, type Functions, type HttpsCallableResult } from 'firebase/functions';
import { app } from '@/lib/firebase';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === 'true';

let _functions: Functions | null = null;

function functions(): Functions {
  if (!_functions) {
    _functions = getFunctions(app, 'europe-west1');
    if (USE_EMULATORS) {
      try { connectFunctionsEmulator(_functions, 'localhost', 5001); } catch { /* already connected */ }
    }
  }
  return _functions;
}

// ---------------------------------------------------------------------------
// Account override: auto-inject __account_id into every callable request.
// Priority: staff impersonation > cross-account farm context.
// ---------------------------------------------------------------------------

let _impersonatedAccountId: string | null = null;
let _farmAccountId: string | null = null;

export function setImpersonatedAccountId(id: string | null) {
  _impersonatedAccountId = id;
}

/** Set by FarmContext when active farm belongs to a different account. */
export function setFarmAccountId(id: string | null) {
  _farmAccountId = id;
}

function httpsCallable<I, O>(fn: Functions, name: string): (data: I) => Promise<HttpsCallableResult<O>> {
  const callable = _rawHttpsCallable<I, O>(fn, name);
  return (data: I) => {
    const accountOverride = _impersonatedAccountId || _farmAccountId;
    if (accountOverride && data && typeof data === 'object') {
      return callable({ ...data, __account_id: accountOverride } as I);
    }
    return callable(data);
  };
}

export function callSendAuthCode(data: { email: string }) {
  return httpsCallable<{ email: string }, { sent: boolean }>(
    functions(),
    'sendAuthCode'
  )(data);
}

export function callVerifyAuthCode(data: { email: string; code: string }) {
  return httpsCallable<{ email: string; code: string }, { token: string; is_new_user: boolean }>(
    functions(),
    'verifyAuthCode'
  )(data);
}

export function callSendPhoneVerification(data: { phone_number: string }) {
  return httpsCallable<{ phone_number: string }, { challenge_id: string }>(
    functions(),
    'sendPhoneVerification'
  )(data);
}

export function callConfirmPhoneVerification(data: { challenge_id: string; code: string }) {
  return httpsCallable<{ challenge_id: string; code: string }, { success: boolean }>(
    functions(),
    'confirmPhoneVerification'
  )(data);
}

export function callLookupNip(data: { nip: string }) {
  return httpsCallable<
    { nip: string },
    { valid: boolean; company_data?: { nazwa: string; adres: string; regon: string }; error?: string }
  >(
    functions(),
    'lookupNip'
  )(data);
}

// Settings - Profile
export function callUpdateUserProfile(data: { display_name: string; photo_url?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'updateUserProfile'
  )(data);
}

// Settings - Email change
export function callRequestEmailChange(data: { new_email: string }) {
  return httpsCallable<typeof data, { sent: boolean }>(
    functions(),
    'requestEmailChange'
  )(data);
}

export function callConfirmEmailChange(data: { new_email: string; code: string }) {
  return httpsCallable<typeof data, { confirmed: boolean }>(
    functions(),
    'confirmEmailChange'
  )(data);
}

// Account deletion — manual 3-phase soft delete
export function callRequestAccountDeletion(data?: { target_uid?: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'requestAccountDeletion'
  )(data ?? {});
}

export function callCancelAccountDeletion(data?: { target_uid?: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'cancelAccountDeletion'
  )(data ?? {});
}

export function callExecuteAccountAnonymization(data?: { target_uid?: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'executeAccountAnonymization'
  )(data ?? {});
}

export function callPurgeAnonymizedAccount(data: { target_uid: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'purgeAnonymizedAccount'
  )(data);
}

// Settings - Phone change (reuses existing phone verification)
export function callRequestPhoneChange(data: { phone_number: string }) {
  return callSendPhoneVerification(data);
}

export function callConfirmPhoneChange(data: { challenge_id: string; code: string }) {
  return callConfirmPhoneVerification(data);
}

// Farm management
export function callCreateFarm(data: { name: string; producerCode?: string }) {
  return httpsCallable<typeof data, { farmId: string }>(
    functions(),
    'createFarm'
  )(data);
}

export function callUpdateFarm(data: { farm_id: string; name?: string; producer_code?: string | null }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'updateFarm'
  )(data);
}

// Settings - Farm billing
export function callUpdateFarmBillingProfile(data: {
  farm_id: string;
  billing_type: 'company' | 'individual';
  nip?: string;
  company_name?: string;
  company_address?: string;
  first_name?: string;
  last_name?: string;
  address?: { street: string; postal_code: string; city: string };
  producer_code?: string | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'updateFarmBillingProfile'
  )(data);
}

// Field management
export function callCreateField(data: {
  farmId: string;
  name: string;
  displayColor?: string;
  boundary?: { type: 'Polygon'; coordinates: number[][][] } | null;
  boundarySource?: string | null;
  areaHectares?: number;
  centroid?: { latitude: number; longitude: number } | null;
  soilCategory?: string | null;
}) {
  return httpsCallable<typeof data, { fieldId: string }>(
    functions(),
    'createField'
  )(data);
}

export function callUpdateFieldBoundary(data: {
  fieldId: string;
  boundary: { type: 'Polygon'; coordinates: number[][][] };
  source: string;
  areaHectares: number;
  centroid: { latitude: number; longitude: number };
  reason?: string;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'updateFieldBoundary'
  )(data);
}

export function callUpdateFieldDetails(data: {
  fieldId: string;
  name?: string;
  displayColor?: string;
  soilCategory?: string | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'updateFieldDetails'
  )(data);
}

export function callDeleteField(data: { fieldId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'deleteField'
  )(data);
}

export interface FieldListItem {
  id: string;
  farmId: string;
  name: string;
  displayColor: string;
  status: string;
  areaHectares: number;
  currentCropName: string | null;
  currentCropVariety: string | null;
  boundarySource: string | null;
  centroid: { latitude: number; longitude: number } | null;
  hasBoundary: boolean;
  boundary: GeoPolygon | null;
}

export function callListFields(data: { farmId: string }) {
  return httpsCallable<typeof data, { fields: FieldListItem[] }>(
    functions(),
    'listFields'
  )(data);
}

export interface FieldDetailResult {
  id: string;
  farmId: string;
  accountId: string;
  name: string;
  displayColor: string;
  status: string;
  boundary: GeoPolygon | null;
  boundarySource: string | null;
  areaHectares: number;
  centroid: { latitude: number; longitude: number } | null;
  soilCategory: string | null;
  currentCropName: string | null;
  currentCropVariety: string | null;
  previousCropName: string | null;
  formalDesignations: Array<{
    seasonYear: number;
    designation: string;
    applicationId: string | null;
  }>;
  cropHistory: Array<{
    id: string;
    seasonYear: number;
    seasonType: string;
    cropName: string;
    cropVariety: string | null;
    yieldTonnesPerHa: number | null;
  }>;
  boundaryRevisionCount: number;
  cadastralParcels: Array<{
    id: string;
    fullNumber: string;
    areaHectares: number | null;
  }>;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

export function callGetFieldDetail(data: { fieldId: string }) {
  return httpsCallable<typeof data, { field: FieldDetailResult }>(
    functions(),
    'getFieldDetail'
  )(data);
}

export type GmlImportResponse =
  | {
      status: 'imported';
      fieldsCreated: number;
      parcelsUpserted: number;
      cropRotationsRecorded: number;
      fieldIds: string[];
      kodProducenta: string;
      rokKampanii: number;
      warnings: string[];
      farmAutoCreated?: boolean;
      producerCodeAutoLinked?: boolean;
      farmName?: string;
    }
  | {
      status: 'farm_selection_required';
      kodProducenta: string;
      rokKampanii: number;
      farms: Array<{ id: string; name: string; producerCode: string | null }>;
    };

export function callImportFieldsFromGml(data: {
  gmlContent: string;
  filename?: string;
  targetFarmId?: string;
}) {
  return httpsCallable<typeof data, GmlImportResponse>(
    functions(),
    'importFieldsFromGml'
  )(data);
}

export interface ParsedGmlField {
  fid: string;
  name: string;
  boundary: GeoPolygon;
  areaHectares: number;
  centroid: GeoPoint;
  cropName?: string;
  oznaczenie?: string;
}

export interface ParseGmlFileResult {
  fields: ParsedGmlField[];
  kodProducenta?: string;
  gmlType: 'dzialkiReferencyjne' | 'uprawy' | 'generic' | 'unknown';
  warnings: string[];
}

export function callParseGmlFile(data: {
  gmlContent: string;
  filename?: string;
}) {
  return httpsCallable<typeof data, ParseGmlFileResult>(
    functions(),
    'parseGmlFile'
  )(data);
}

export function callRecordCropRotation(data: {
  fieldId: string;
  seasonYear: number;
  seasonType: 'main' | 'cover' | 'catch' | 'stubble';
  cropName: string;
  cropVariety?: string | null;
  capCompliant?: boolean;
  notes?: string | null;
}) {
  return httpsCallable<typeof data, { entryId: string }>(
    functions(),
    'recordCropRotation'
  )(data);
}

// ---------------------------------------------------------------------------
// Season Plan
// ---------------------------------------------------------------------------

export function callRevertSeasonPlanToDraft(data: { farmId: string; season: string; reason: string }) {
  return httpsCallable<typeof data, { planId: string; status: string }>(
    functions(),
    'revertSeasonPlanToDraft'
  )(data);
}

export function callRemoveFieldFromSeasonPlan(data: { farmId: string; season: string; cropRotationEntryId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(),
    'removeFieldFromSeasonPlan'
  )(data);
}

// ---------------------------------------------------------------------------
// Inventory Manager
// ---------------------------------------------------------------------------

export function callGetInventory(data: { farm_id: string }) {
  return httpsCallable<typeof data, {
    items: unknown[];
    recentMovements: unknown[];
    storageLocations: unknown[];
    categorySummaries: unknown[];
    alerts: unknown[];
  }>(functions(), 'getInventory')(data);
}

export function callAddStock(data: {
  farm_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_cost: number;
  storage_location_id?: string;
  source_type?: string;
  invoice_number?: string;
  supplier_name?: string;
  batch_number?: string;
  expiry_date?: string;
  notes?: string;
}) {
  return httpsCallable<typeof data, { inventoryItemId: string; movementId: string }>(
    functions(), 'addStock'
  )(data);
}

export function callRemoveStock(data: {
  farm_id: string;
  inventory_item_id: string;
  quantity: number;
  reason_type?: string;
  field_id?: string;
  notes?: string;
}) {
  return httpsCallable<typeof data, { movementId: string }>(
    functions(), 'removeStock'
  )(data);
}

export function callGetStockMovements(data: { farm_id: string; limit?: number; direction?: string; category?: string }) {
  return httpsCallable<typeof data, { movements: unknown[] }>(
    functions(), 'getStockMovements'
  )(data);
}

export function callGetStorageLocations(data: { farm_id: string }) {
  return httpsCallable<typeof data, { locations: unknown[] }>(
    functions(), 'getStorageLocations'
  )(data);
}

export function callGetRefuelings(data: { farm_id: string; limit?: number; tank_id?: string }) {
  return httpsCallable<typeof data, { refuelings: unknown[] }>(
    functions(), 'getRefuelings'
  )(data);
}

export function callLogRefueling(data: {
  farm_id: string;
  tank_id: string;
  equipment_name?: string;
  quantity_liters: number;
  meter_reading?: number;
  meter_unit?: string;
  notes?: string;
}) {
  return httpsCallable<typeof data, { refuelingId: string }>(
    functions(), 'logRefueling'
  )(data);
}

export function callSeedInventoryData(data?: { farm_id?: string }) {
  return httpsCallable<typeof data, { seeded: boolean; counts: Record<string, number> }>(
    functions(), 'seedInventoryData'
  )(data ?? {});
}

export function callGetInvoices(data: { farm_id: string; status?: string }) {
  return httpsCallable<typeof data, { invoices: unknown[] }>(
    functions(), 'getInvoices'
  )(data);
}

export function callApproveInvoice(data: { farm_id: string; invoice_id: string }) {
  return httpsCallable<typeof data, { success: boolean; itemsAdded: number; itemIds: string[] }>(
    functions(), 'approveInvoice'
  )(data);
}

export function callRejectInvoice(data: { farm_id: string; invoice_id: string; reason?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'rejectInvoice'
  )(data);
}

export function callCreateFuelTank(data: {
  farm_id: string;
  name: string;
  fuel_type: string;
  capacity_liters: number;
  current_level_liters?: number;
  low_level_threshold_pct?: number;
  cost_per_liter?: number;
}) {
  return httpsCallable<typeof data, { tankId: string }>(
    functions(), 'createFuelTank'
  )(data);
}

// Inventory config (edit/archive/versioning)
export function callUpdateFuelTank(data: {
  farm_id: string;
  tank_id: string;
  name?: string;
  fuel_type?: string;
  capacity_liters?: number;
  low_level_threshold_pct?: number;
  cost_per_liter?: number;
  change_summary?: string;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'updateFuelTank'
  )(data);
}

export function callArchiveFuelTank(data: { farm_id: string; tank_id: string; reason?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'archiveFuelTank'
  )(data);
}

export function callRestoreFuelTank(data: { farm_id: string; tank_id: string; target_version?: number }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'restoreFuelTank'
  )(data);
}

export function callGetFuelTankHistory(data: { farm_id: string; tank_id: string; limit?: number }) {
  return httpsCallable<typeof data, { revisions: unknown[] }>(
    functions(), 'getFuelTankHistory'
  )(data);
}

export function callCreateStorageLocation(data: {
  farm_id: string;
  name: string;
  type: string;
  capacity_info?: string;
  notes?: string;
}) {
  return httpsCallable<typeof data, { locationId: string }>(
    functions(), 'createStorageLocation'
  )(data);
}

export function callUpdateStorageLocation(data: {
  farm_id: string;
  location_id: string;
  name?: string;
  type?: string;
  capacity_info?: string;
  notes?: string;
  change_summary?: string;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'updateStorageLocation'
  )(data);
}

export function callArchiveStorageLocation(data: { farm_id: string; location_id: string; reason?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'archiveStorageLocation'
  )(data);
}

export function callUpdateInventoryItem(data: {
  farm_id: string;
  item_id: string;
  product_name?: string;
  category?: string;
  low_stock_threshold?: number | null;
  storage_location_id?: string | null;
  notes?: string | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'updateInventoryItem'
  )(data);
}

// KSeF integration
export function callSaveKsefConfig(data: {
  farm_id: string;
  nip: string;
  token: string;
  environment?: 'test' | 'production';
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'saveKsefConfig'
  )(data);
}

export function callGetKsefConfig(data: { farm_id: string }) {
  return httpsCallable<typeof data, {
    configured: boolean;
    nip: string | null;
    environment: string | null;
    tokenMasked: string | null;
  }>(functions(), 'getKsefConfig')(data);
}

export function callSyncKsef(data: { farm_id: string; date_from?: string; date_to?: string }) {
  return httpsCallable<typeof data, {
    synced: number;
    total: number;
    skipped?: number;
    message: string;
  }>(functions(), 'syncKsef')(data);
}

// OCR Invoice scanning
export function callOcrInvoice(data: {
  farm_id: string;
  image_base64: string;
  filename: string;
  mime_type: string;
}) {
  return httpsCallable<typeof data, {
    raw_text: string;
    confidence: number;
    extracted: {
      invoice_number: string | null;
      invoice_date: string | null;
      supplier_name: string | null;
      supplier_nip: string | null;
      buyer_nip: string | null;
      total_net: number | null;
      total_vat: number | null;
      total_gross: number | null;
      payment_due_date: string | null;
      payment_method: string | null;
      bank_account: string | null;
      items: Array<{
        product_name: string;
        quantity: number | null;
        unit: string | null;
        unit_price_net: number | null;
        value_net: number | null;
        vat_rate: string | null;
        value_gross: number | null;
        guessed_category: string;
      }>;
    };
  }>(functions(), 'ocrInvoice')(data);
}

// Create Invoice from OCR / manual
export function callCreateInvoice(data: {
  farm_id: string;
  invoice_number: string;
  invoice_date: string;
  supplier_name: string;
  supplier_nip: string;
  total_net: number;
  total_vat: number;
  total_gross: number;
  source: string;
  ocr_confidence?: number;
  items: Array<{
    product_name: string;
    quantity: number;
    unit: string;
    unit_price_net: number;
    total_net: number;
    vat_rate: string;
    total_gross: number;
    guessed_category: string;
    status: string;
    match_confidence: number;
  }>;
}) {
  return httpsCallable<typeof data, { success: boolean; invoice_id: string }>(functions(), 'createInvoice')(data);
}

// ---------------------------------------------------------------------------
// Crop Catalog — Versioning & COBORU Sync
// ---------------------------------------------------------------------------

export function callListCropCatalogVersions() {
  return httpsCallable<void, { versions: Array<{
    id: string;
    createdAt: string | null;
    createdBy: string;
    description: string;
    cropCount: number;
    varietyCount: number;
  }> }>(functions(), 'listCropCatalogVersions')();
}

export function callCreateCropCatalogVersion(data: { description: string }) {
  return httpsCallable<typeof data, { versionId: string }>(
    functions(), 'createCropCatalogVersion'
  )(data);
}

export function callRollbackCropCatalogVersion(data: { versionId: string }) {
  return httpsCallable<typeof data, { success: boolean; restoredCount: number }>(
    functions(), 'rollbackCropCatalogVersion'
  )(data);
}

export function callSyncCropCatalogFromCoboru(data: {
  varieties: Array<{
    name: string;
    crop: string;
    qualityClass?: string;
    yearRecommended: number;
    breeder?: string;
    traits: {
      yieldPotential: number;
      winterHardiness?: number;
      diseaseResistance?: number;
      lodgingResistance?: number;
      proteinContent?: number;
    };
  }>;
  source?: string;
}) {
  return httpsCallable<typeof data, {
    added: number;
    updated: number;
    deactivated: number;
    totalVarieties: number;
  }>(functions(), 'syncCropCatalogFromCoboru')(data);
}

// ---------------------------------------------------------------------------
// Fertilization Plans — Poznań School
// ---------------------------------------------------------------------------

export function callCreateFertilizationPlan(data: {
  fieldId: string;
  farmId?: string;
  season: string;
  crop: string;
  plannedYield: number;
  labMethod: string;
  soilCategory: string;
}) {
  return httpsCallable<typeof data, { planId: string }>(
    functions(), 'createFertilizationPlan'
  )(data);
}

export function callGetFertilizationPlan(data: { planId: string }) {
  return httpsCallable<typeof data, { plan: unknown }>(
    functions(), 'getFertilizationPlan'
  )(data);
}

export function callListFertilizationPlans(data: { farmId?: string; fieldId?: string; season?: string }) {
  return httpsCallable<typeof data, { plans: unknown[] }>(
    functions(), 'listFertilizationPlans'
  )(data);
}

export function callAddSamplesToPlan(data: {
  planId: string;
  samples: Array<{ id: string; P: number; K: number; Mg: number; pH: number; soilCategory: string }>;
}) {
  return httpsCallable<typeof data, { plan: unknown }>(
    functions(), 'addSamplesToPlan'
  )(data);
}

export function callUpdatePlanAssumptions(data: {
  planId: string;
  yieldCorrections?: { P: number; K: number; Mg: number };
  mineralFertilizers?: Array<{ name: string; dose: number; N: number; P2O5: number; K2O: number; MgO: number }>;
  organicFertilizers?: Array<{ type: string; dose: number; N: number; P2O5: number; K2O: number; MgO: number; utilization: { N: number; P2O5: number; K2O: number; MgO: number } }>;
}) {
  return httpsCallable<typeof data, { plan: unknown }>(
    functions(), 'updatePlanAssumptions'
  )(data);
}

export function callCalculateFertilizationPlan(data: { planId: string }) {
  return httpsCallable<typeof data, { plan: unknown }>(
    functions(), 'calculateFertilizationPlan'
  )(data);
}

export function callApproveFertilizationPlan(data: { planId: string }) {
  return httpsCallable<typeof data, { plan: unknown }>(
    functions(), 'approveFertilizationPlan'
  )(data);
}

export function callGetAvailableCrops() {
  return httpsCallable<void, { crops: Array<{ id: string; name: string }> }>(
    functions(), 'getAvailableCrops'
  )();
}

// Settings - List farms
export function callListFarms() {
  return httpsCallable<void, { farms: Array<{
    id: string;
    name: string;
    producerCode: string | null;
    totalAreaHectares: number;
    fieldCount: number;
    status: string;
  }> }>(
    functions(),
    'listFarms'
  )();
}

// ---------------------------------------------------------------------------
// Treatment Registry (Rejestr zabiegow)
// ---------------------------------------------------------------------------

export function callGetTreatmentDashboard(data: { farm_id: string; season_year?: number }) {
  return httpsCallable<typeof data, {
    treatments: unknown[];
    statusSummary: unknown[];
    categorySummary: unknown[];
    totalCost: number;
    totalAreaHa: number;
  }>(functions(), 'getTreatmentDashboard')(data);
}

export function callListTreatmentTypes(data: { farm_id: string }) {
  return httpsCallable<typeof data, { types: unknown[] }>(
    functions(), 'listTreatmentTypes'
  )(data);
}

export function callCreateTreatment(data: {
  farm_id: string;
  treatment_type_id: string;
  field_ids: string[];
  treated_area_ha: number;
  crop_name?: string;
  bbch_stage?: string;
  planned_date?: string;
  notes?: string;
}) {
  return httpsCallable<typeof data, { treatmentId: string }>(
    functions(), 'createTreatment'
  )(data);
}

export function callAddTreatmentProduct(data: {
  farm_id: string;
  treatment_id: string;
  inventory_item_id: string;
  dosage_per_ha: number;
  dosage_unit: string;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'addTreatmentProduct'
  )(data);
}

export function callStartTreatment(data: { farm_id: string; treatment_id: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'startTreatment'
  )(data);
}

export function callCompleteTreatment(data: { farm_id: string; treatment_id: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'completeTreatment'
  )(data);
}

export function callCancelTreatment(data: { farm_id: string; treatment_id: string; reason?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'cancelTreatment'
  )(data);
}

export function callCreateTreatmentType(data: {
  farm_id: string;
  name: string;
  category: string;
  icon?: string;
  color?: string;
  requires_product?: boolean;
  requires_dosage?: boolean;
  requires_sor_compliance?: boolean;
}) {
  return httpsCallable<typeof data, { typeId: string }>(
    functions(), 'createTreatmentType'
  )(data);
}

export function callGetTreatmentsByField(data: { farm_id: string; field_id: string; season_year?: number }) {
  return httpsCallable<typeof data, { treatments: unknown[] }>(
    functions(), 'getTreatmentsByField'
  )(data);
}

// ---------------------------------------------------------------------------
// CRM Module
// ---------------------------------------------------------------------------

// Contacts
export function callCrmCreateContact(data: {
  firstName: string; lastName: string; email?: string | null; phone?: string | null;
  position?: string | null; contactRole: string; preferredContactMethod: string;
  companyId?: string | null; notes?: string | null; tags?: string[];
}) {
  return httpsCallable<typeof data, { contactId: string }>(functions(), 'crmCreateContact')(data);
}

export function callCrmUpdateContact(data: {
  contactId: string; firstName?: string; lastName?: string; email?: string | null;
  phone?: string | null; position?: string | null; contactRole?: string;
  preferredContactMethod?: string; notes?: string | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateContact')(data);
}

export function callCrmDeleteContact(data: { contactId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmDeleteContact')(data);
}

export function callCrmListContacts(data?: { search?: string; companyId?: string; status?: string; ownerId?: string }) {
  return httpsCallable<typeof data, { contacts: unknown[] }>(functions(), 'crmListContacts')(data ?? {});
}

export function callCrmGetContact(data: { contactId: string }) {
  return httpsCallable<typeof data, { contact: unknown }>(functions(), 'crmGetContact')(data);
}

// Companies
export function callCrmCreateCompany(data: {
  name: string; nip?: string | null; legalEntityType: string;
  address: { street?: string | null; city: string; postalCode?: string | null; voivodeship?: string | null; powiat?: string | null; gmina?: string | null };
  totalHectares?: number | null; mainCrops?: string[]; farmCount?: number;
  website?: string | null; notes?: string | null; tags?: string[];
}) {
  return httpsCallable<typeof data, { companyId: string }>(functions(), 'crmCreateCompany')(data);
}

export function callCrmUpdateCompany(data: {
  companyId: string; name?: string; nip?: string | null; legalEntityType?: string;
  address?: { street?: string | null; city: string; postalCode?: string | null; voivodeship?: string | null; powiat?: string | null; gmina?: string | null };
  totalHectares?: number | null; mainCrops?: string[]; farmCount?: number;
  website?: string | null; notes?: string | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateCompany')(data);
}

export function callCrmDeleteCompany(data: { companyId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmDeleteCompany')(data);
}

export function callCrmListCompanies(data?: { search?: string; status?: string; ownerId?: string }) {
  return httpsCallable<typeof data, { companies: unknown[] }>(functions(), 'crmListCompanies')(data ?? {});
}

export function callCrmGetCompany(data: { companyId: string }) {
  return httpsCallable<typeof data, { company: unknown }>(functions(), 'crmGetCompany')(data);
}

// Deals
export function callCrmCreateDeal(data: {
  name: string; companyId: string; contactId: string; pipelineId: string;
  stageId: string; season: string; expectedCloseDate?: string | null;
  lineItems?: unknown[]; notes?: string | null; tags?: string[];
}) {
  return httpsCallable<typeof data, { dealId: string }>(functions(), 'crmCreateDeal')(data);
}

export function callCrmUpdateDeal(data: {
  dealId: string; name?: string; season?: string; expectedCloseDate?: string | null;
  notes?: string | null; tags?: string[]; lineItems?: unknown[];
}) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateDeal')(data);
}

export function callCrmMoveDealStage(data: { dealId: string; newStageId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmMoveDealStage')(data);
}

export function callCrmListDeals(data?: { ownerId?: string; status?: string; pipelineId?: string }) {
  return httpsCallable<typeof data, { deals: unknown[] }>(functions(), 'crmListDeals')(data ?? {});
}

export function callCrmGetDeal(data: { dealId: string }) {
  return httpsCallable<typeof data, { deal: unknown }>(functions(), 'crmGetDeal')(data);
}

export function callCrmListDealsByStage(data: { pipelineId: string }) {
  return httpsCallable<typeof data, { stages: unknown[] }>(functions(), 'crmListDealsByStage')(data);
}

// Products
export function callCrmCreateProduct(data: {
  name: string; shortName: string; description: string; category: string;
  pricingModel: string; basePrice: number; priceUnit: string; vatRate: number;
  costComponents?: unknown[]; tiers?: unknown[]; seasonalAvailability?: string[];
  applicableCrops?: string[]; sortOrder?: number;
}) {
  return httpsCallable<typeof data, { productId: string }>(functions(), 'crmCreateProduct')(data);
}

export function callCrmUpdateProduct(data: {
  productId: string; action: string; payload: unknown;
}) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateProduct')(data);
}

export function callCrmListProducts() {
  return httpsCallable<void, { products: unknown[] }>(functions(), 'crmListProducts')();
}

// Quotes
export function callCrmCreateQuote(data: {
  dealId: string; companyId: string; contactId: string; title: string;
  season: string; lineItems?: unknown[]; fieldScopes?: unknown[];
  paymentSchedule?: unknown[]; discountType?: string;
  discountValue?: number; validUntil: string; paymentTerms: string;
  notes?: string | null; templateId: string;
}) {
  return httpsCallable<typeof data, { quoteId: string; quoteNumber: string }>(functions(), 'crmCreateQuote')(data);
}

export function callCrmDuplicateQuote(data: { sourceQuoteId: string }) {
  return httpsCallable<typeof data, { quoteId: string; quoteNumber: string }>(functions(), 'crmDuplicateQuote')(data);
}

export function callCrmReassignQuote(data: { quoteId: string; newOwnerId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmReassignQuote')(data);
}

export function callCrmListQuoteViews(data: { quoteId: string }) {
  return httpsCallable<typeof data, { views: unknown[]; total: number }>(functions(), 'crmListQuoteViews')(data);
}

export function callCrmUpdateQuote(data: { quoteId: string; title?: string; season?: string; notes?: string | null; lineItems?: unknown[] }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateQuote')(data);
}

export function callCrmSendQuote(data: { quoteId: string }) {
  return httpsCallable<typeof data, { success: boolean; shareToken: string }>(functions(), 'crmSendQuote')(data);
}

export function callCrmListQuotes(data?: { dealId?: string; companyId?: string }) {
  return httpsCallable<typeof data, { quotes: unknown[] }>(functions(), 'crmListQuotes')(data ?? {});
}

export function callCrmGetQuote(data: { quoteId: string }) {
  return httpsCallable<typeof data, { quote: unknown }>(functions(), 'crmGetQuote')(data);
}

export function callCrmGetQuoteByToken(data: { token: string }) {
  return httpsCallable<typeof data, { quote: unknown }>(functions(), 'crmGetQuoteByToken')(data);
}

// Activities
export function callCrmCreateActivity(data: {
  type: string; subject: string; body: string;
  contactId?: string | null; companyId?: string | null;
  dealId?: string | null; quoteId?: string | null;
  callDuration?: number | null; callDirection?: string | null;
  assignedTo?: string | null; dueDate?: string | null; source?: string;
}) {
  return httpsCallable<typeof data, { activityId: string }>(functions(), 'crmCreateActivity')(data);
}

export function callCrmListActivities(data?: { contactId?: string; companyId?: string; dealId?: string }) {
  return httpsCallable<typeof data, { activities: unknown[] }>(functions(), 'crmListActivities')(data ?? {});
}

// Pipeline
export function callCrmCreatePipeline(data: { name: string; description?: string | null; isDefault?: boolean; stages?: unknown[] }) {
  return httpsCallable<typeof data, { pipelineId: string }>(functions(), 'crmCreatePipeline')(data);
}

export function callCrmUpdatePipeline(data: { pipelineId: string; name?: string; description?: string | null; stages?: unknown[] }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdatePipeline')(data);
}

export function callCrmGetPipeline(data: { pipelineId: string }) {
  return httpsCallable<typeof data, { pipeline: unknown }>(functions(), 'crmGetPipeline')(data);
}

export function callCrmListPipelines() {
  return httpsCallable<void, { pipelines: unknown[] }>(functions(), 'crmListPipelines')();
}

// Leads
export function callCrmCreateLead(data: {
  phoneNumber: string; firstName?: string | null; lastName?: string | null;
  regionId: string; estimatedHectares?: number | null;
  estimatedCropTypes?: string[]; source?: string;
  assignedTo?: string | null; notes?: string; tags?: string[];
}) {
  return httpsCallable<typeof data, { leadId: string }>(functions(), 'crmCreateLead')(data);
}

export function callCrmUpdateLead(data: {
  leadId: string; firstName?: string | null; lastName?: string | null;
  regionId?: string; estimatedHectares?: number | null;
  estimatedCropTypes?: string[]; notes?: string; tags?: string[];
  assignedTo?: string | null; nextFollowUpAt?: unknown | null;
}) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmUpdateLead')(data);
}

export function callCrmQualifyLead(data: { leadId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmQualifyLead')(data);
}

export function callCrmRejectLead(data: { leadId: string; reason: string }) {
  return httpsCallable<typeof data, { success: boolean }>(functions(), 'crmRejectLead')(data);
}

export function callCrmConvertLead(data: {
  leadId: string; contactRole: string; preferredContactMethod: string;
  email?: string | null; companyName: string; legalEntityType: string;
  address: { street?: string | null; city: string; postalCode?: string | null; voivodeship?: string | null; powiat?: string | null; gmina?: string | null };
  totalHectares?: number | null; mainCrops?: string[]; nip?: string | null;
}) {
  return httpsCallable<typeof data, { contactId: string; companyId: string }>(functions(), 'crmConvertLead')(data);
}

export function callCrmListLeads(data?: { status?: string; assignedTo?: string; source?: string }) {
  return httpsCallable<typeof data, { leads: unknown[] }>(functions(), 'crmListLeads')(data ?? {});
}

export function callCrmGetLead(data: { leadId: string }) {
  return httpsCallable<typeof data, { lead: unknown }>(functions(), 'crmGetLead')(data);
}

// Import Pipeline
export function callCrmImportFromHubSpot(data: {
  apiKey: string; pipelineId: string; defaultStageId: string;
  defaultOwnerId: string; dryRun?: boolean;
}) {
  return httpsCallable<typeof data, { importLogId: string }>(functions(), 'crmImportFromHubSpot')(data);
}

export function callCrmImportFromConpeek(data: {
  csvContent?: string; apiKey?: string; importType: 'calls' | 'sms' | 'campaigns';
  defaultOwnerId: string; dryRun?: boolean;
}) {
  return httpsCallable<typeof data, { importLogId: string }>(functions(), 'crmImportFromConpeek')(data);
}

export function callCrmImportFromSmsApi(data: {
  apiToken: string; dateFrom?: string; dateTo?: string;
  defaultOwnerId: string; dryRun?: boolean;
}) {
  return httpsCallable<typeof data, { importLogId: string }>(functions(), 'crmImportFromSmsApi')(data);
}

export function callCrmGetImportStatus(data: { importLogId: string }) {
  return httpsCallable<typeof data, {
    id: string; source: string; status: string; dryRun: boolean;
    stats: { total: number; imported: number; skipped: number; failed: number };
    errors: Array<{ externalId: string; message: string }>;
    startedAt: { seconds: number; nanoseconds: number };
    completedAt: { seconds: number; nanoseconds: number } | null;
  }>(functions(), 'crmGetImportStatus')(data);
}

export function callCrmListImportLogs(data?: { limit?: number }) {
  return httpsCallable<typeof data, {
    logs: Array<{
      id: string; source: string; status: string; dryRun: boolean;
      stats: { total: number; imported: number; skipped: number; failed: number };
      errors: Array<{ externalId: string; message: string }>;
      startedAt: { seconds: number; nanoseconds: number };
      completedAt: { seconds: number; nanoseconds: number } | null;
    }>;
  }>(functions(), 'crmListImportLogs')(data ?? {});
}

// Sales Analytics
export function callCrmGetSalesAnalytics() {
  return httpsCallable<void, {
    totalCalls: number;
    totalDurationSeconds: number;
    avgDurationSeconds: number;
    avgSentimentScore: number | null;
    sentimentDistribution: { positive: number; neutral: number; negative: number };
    recentCalls: Array<{
      id: string; contactId: string | null; subject: string;
      callDuration: number | null; callDirection: string | null;
      sentimentScore: number | null; sentimentLabel: string | null;
      createdAt: unknown;
    }>;
  }>(functions(), 'crmGetSalesAnalytics')();
}

// Dashboard
export function callCrmGetDashboard() {
  return httpsCallable<void, {
    openDeals: number; pipelineValue: number; wonThisMonth: number; lostThisMonth: number;
    dealsByStage: Array<{ stageId: string; stageName: string; count: number; value: number }>;
  }>(functions(), 'crmGetDashboard')();
}

// ---------------------------------------------------------------------------
// Team Management
// ---------------------------------------------------------------------------

export interface FarmMemberDto {
  uid: string;
  display_name: string;
  email: string;
  role: string;
  joined_at: { seconds: number; nanoseconds: number };
}

export interface FarmInvitationDto {
  id: string;
  email: string;
  role: string;
  status: string;
  invited_by: string;
  invited_by_name: string;
  created_at: { seconds: number; nanoseconds: number };
  expires_at: { seconds: number; nanoseconds: number };
}

export function callListFarmMembers(data: { farm_id: string }) {
  return httpsCallable<typeof data, { members: FarmMemberDto[]; invitations: FarmInvitationDto[] }>(
    functions(), 'listFarmMembers',
  )(data);
}

export function callInviteFarmMember(data: { farm_id: string; email: string; role: string }) {
  return httpsCallable<typeof data, { invitation_id: string }>(
    functions(), 'inviteFarmMember',
  )(data);
}

export function callRemoveFarmMember(data: { farm_id: string; user_id: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'removeFarmMember',
  )(data);
}

export function callChangeFarmMemberRole(data: { farm_id: string; user_id: string; new_role: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'changeFarmMemberRole',
  )(data);
}

export function callCancelFarmInvitation(data: { farm_id: string; invitation_id: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'cancelFarmInvitation',
  )(data);
}

export function callAcceptFarmInvitation(data: { farm_id: string; invitation_id: string; account_id: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'acceptFarmInvitation',
  )(data);
}

// ---------------------------------------------------------------------------
// Admin Panel
// ---------------------------------------------------------------------------

export interface AdminUserSummary {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  account_status: string;
  verification_level: string;
  staff_role: string | null;
  last_login_at: { seconds: number; nanoseconds: number } | null;
  created_at: { seconds: number; nanoseconds: number } | null;
  farm_memberships: Array<{ farm_id: string; farm_name: string; role: string }>;
}

export interface AdminUserDetail extends AdminUserSummary {
  phone: string | null;
  phone_verified: boolean;
  auth_method: string;
  mfa_enabled: boolean;
  photo_url: string | null;
  partner_type: string | null;
  updated_at: { seconds: number; nanoseconds: number } | null;
  workos_user_id: string | null;
  deletion_requested_at: { seconds: number; nanoseconds: number } | null;
  deletion_requested_by: string | null;
  anonymized_at: { seconds: number; nanoseconds: number } | null;
  retention_policy: {
    user_type_at_deletion: string;
    min_retention_until: { seconds: number; nanoseconds: number };
    legal_basis: string;
    eligible_for_purge: boolean;
  } | null;
  employment_info: {
    hire_date: { seconds: number; nanoseconds: number } | null;
    termination_date: { seconds: number; nanoseconds: number } | null;
    contract_type: string;
  } | null;
  sync_status: {
    workos_user_id: string | null;
    firebase_auth_exists: boolean;
    firestore_exists: boolean;
    workos_exists: boolean;
    sync_status: string;
    last_checked_at: { seconds: number; nanoseconds: number } | null;
    mismatch_details: string[];
  } | null;
}

export function callAdminListAllUsers(data?: {
  user_type?: string;
  account_status?: string;
  verification_level?: string;
  staff_role?: string;
  search?: string;
  limit?: number;
  cursor?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
}) {
  return httpsCallable<typeof data, {
    users: AdminUserSummary[];
    next_cursor: string | null;
    total_estimate: number;
  }>(functions(), 'adminListAllUsers')(data ?? {});
}

export function callAdminGetUserDetail(data: { uid: string }) {
  return httpsCallable<typeof data, { user: AdminUserDetail }>(
    functions(), 'adminGetUserDetail',
  )(data);
}

export function callAdminSuspendUser(data: { uid: string; action: 'suspend' | 'reactivate' }) {
  return httpsCallable<typeof data, { success: boolean; new_status: string }>(
    functions(), 'adminSuspendUser',
  )(data);
}

export function callAdminUpdateUser(data: { uid: string; display_name?: string; user_type?: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'adminUpdateUser',
  )(data);
}

export function callAdminChangeStaffRole(data: { uid: string; new_role: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'adminChangeStaffRole',
  )(data);
}

export function callAdminDeleteUser(data: { uid: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'adminDeleteUser',
  )(data);
}

export function callAdminForceAnonymize(data: { uid: string }) {
  return httpsCallable<typeof data, { success: boolean; phase: string }>(
    functions(), 'adminForceAnonymize',
  )(data);
}

export function callAdminRevokeUserSessions(data: { uid: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'adminRevokeUserSessions',
  )(data);
}

// Sync Dashboard
export interface SyncOrphan {
  uid: string;
  type: string;
  email: string;
  workos_user_id: string | null;
  mismatch_details: string[];
  last_checked_at: { seconds: number; nanoseconds: number } | null;
}

export interface SyncDashboardData {
  firebase_count: number;
  workos_count: number;
  synced: number;
  orphans: SyncOrphan[];
  last_scan_at: { seconds: number; nanoseconds: number } | null;
}

export function callAdminGetSyncDashboard() {
  return httpsCallable<void, SyncDashboardData>(
    functions(), 'adminGetSyncDashboard',
  )();
}

export function callAdminTriggerSyncScan() {
  return httpsCallable<void, {
    success: boolean;
    firebase_count: number;
    workos_count: number;
    synced: number;
    orphans_found: number;
  }>(functions(), 'adminTriggerSyncScan')();
}

export function callAdminFixSyncOrphan(data: {
  sync_doc_id: string;
  action: 'create_in_firebase' | 'create_in_workos' | 'delete_orphan';
}) {
  return httpsCallable<typeof data, { success: boolean; action_taken: string }>(
    functions(), 'adminFixSyncOrphan',
  )(data);
}

// Retention Dashboard
export interface RetentionAccount {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  account_status: string;
  deletion_requested_at: { seconds: number; nanoseconds: number } | null;
  anonymized_at: { seconds: number; nanoseconds: number } | null;
  retention_policy: {
    user_type_at_deletion: string;
    min_retention_until: { seconds: number; nanoseconds: number };
    legal_basis: string;
    eligible_for_purge: boolean;
  } | null;
}

export interface RetentionDashboardData {
  pending_deletion: RetentionAccount[];
  anonymized: RetentionAccount[];
  eligible_for_purge: number;
  last_scan_at: { seconds: number; nanoseconds: number } | null;
}

export function callAdminGetRetentionDashboard() {
  return httpsCallable<void, RetentionDashboardData>(
    functions(), 'adminGetRetentionDashboard',
  )();
}

export function callAdminBulkPurge(data: { uids: string[] }) {
  return httpsCallable<typeof data, {
    success: boolean;
    purged: number;
    skipped: number;
    errors: string[];
  }>(functions(), 'adminBulkPurge')(data);
}

export function callAdminPurgeUser(data: { uid: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'adminPurgeUser',
  )(data);
}

export function callAdminTriggerRetentionScan() {
  return httpsCallable<void, {
    success: boolean;
    scanned: number;
    newly_eligible: number;
  }>(functions(), 'adminTriggerRetentionScan')();
}

// Audit Logs
export interface AuditLogEntry {
  id: string;
  uid: string;
  event_type: string;
  target_uid: string;
  ip_address: string;
  user_agent: string;
  metadata: Record<string, unknown> | null;
  created_at: { seconds: number; nanoseconds: number } | null;
}

export function callAdminGetAuditLogs(data?: {
  event_type?: string;
  target_uid?: string;
  staff_uid?: string;
  date_from?: string;
  date_to?: string;
  limit?: number;
  cursor?: string;
}) {
  return httpsCallable<typeof data, {
    logs: AuditLogEntry[];
    next_cursor: string | null;
  }>(functions(), 'adminGetAuditLogs')(data ?? {});
}

// ---- Staff impersonation ----

export interface UserSummary {
  uid: string;
  display_name: string;
  email: string;
  user_type: string;
  farm_memberships: Array<{ farm_id: string; farm_name: string; role: string }>;
}

export function callListUsersForStaff(data?: { search?: string; limit?: number; offset?: number }) {
  return httpsCallable<typeof data, { users: UserSummary[]; total: number }>(
    functions(), 'listUsersForStaff',
  )(data ?? {});
}

export function callGetClientAccountForStaff(data: { clientUid: string }) {
  return httpsCallable<typeof data, {
    user: UserSummary;
    farms: Array<Record<string, unknown>>;
    fields: Array<Record<string, unknown>>;
  }>(functions(), 'getClientAccountForStaff')(data);
}

// ---------------------------------------------------------------------------
// Communication Context
// ---------------------------------------------------------------------------

export function callCommCreateConversation(data: {
  contactId: string; contactName: string; contactPhone: string;
  channel: string; assignedTo?: string; tags?: string[];
}) {
  return httpsCallable<typeof data, { conversationId: string }>(
    functions(), 'commCreateConversation',
  )(data);
}

export function callCommSendMessage(data: {
  conversationId: string; body: string; mediaUrl?: string;
}) {
  return httpsCallable<typeof data, { messageId: string }>(
    functions(), 'commSendMessage',
  )(data);
}

export function callCommListConversations(data?: {
  assignedTo?: string; channel?: string; status?: string;
  search?: string; limit?: number; offset?: number;
}) {
  return httpsCallable<typeof data, {
    conversations: Array<{
      id: string; contactId: string; contactName: string; contactPhone: string;
      channel: string; status: string; lastMessageAt: unknown;
      lastMessagePreview: string | null; unreadCount: number;
      assignedTo: string | null; tags: string[];
      createdAt: unknown; updatedAt: unknown;
    }>; total: number;
  }>(functions(), 'commListConversations')(data ?? {});
}

export function callCommGetConversation(data: {
  conversationId: string; messageLimit?: number;
}) {
  return httpsCallable<typeof data, {
    conversation: {
      id: string; contactId: string; contactName: string; contactPhone: string;
      channel: string; status: string; lastMessageAt: unknown;
      lastMessagePreview: string | null; unreadCount: number;
      assignedTo: string | null; tags: string[];
      createdAt: unknown; updatedAt: unknown;
    };
    messages: Array<{
      id: string; conversationId: string; direction: string; channel: string;
      body: string; mediaUrl: string | null; status: string;
      senderType: string; senderId: string | null;
      sentAt: unknown; deliveredAt: unknown; readAt: unknown; createdAt: unknown;
    }>;
  }>(functions(), 'commGetConversation')(data);
}

export function callCommArchiveConversation(data: { conversationId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'commArchiveConversation',
  )(data);
}

export function callCommCreateTemplate(data: {
  name: string; channel: string; body: string;
  variables?: string[]; category?: string;
}) {
  return httpsCallable<typeof data, { templateId: string }>(
    functions(), 'commCreateTemplate',
  )(data);
}

export function callCommListTemplates(data?: {
  channel?: string; activeOnly?: boolean;
}) {
  return httpsCallable<typeof data, {
    templates: Array<{
      id: string; name: string; channel: string; body: string;
      variables: string[]; category: string; isActive: boolean;
      createdAt: unknown; updatedAt: unknown;
    }>;
  }>(functions(), 'commListTemplates')(data ?? {});
}

// ---------------------------------------------------------------------------
// Communication — Calls
// ---------------------------------------------------------------------------

export function callCommInitiateCall(data: {
  contactId: string; contactName: string; contactPhone: string;
}) {
  return httpsCallable<typeof data, { callSessionId: string }>(
    functions(), 'commInitiateCall',
  )(data);
}

export function callCommCompleteCall(data: {
  callSessionId: string; durationSeconds: number; recordingUrl?: string;
}) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'commCompleteCall',
  )(data);
}

export function callCommTranscribeCall(data: { callSessionId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'commTranscribeCall',
  )(data);
}

export function callCommAnalyzeCallSentiment(data: { callSessionId: string }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'commAnalyzeCallSentiment',
  )(data);
}

export function callCommListCallSessions(data?: {
  contactId?: string; agentId?: string; limit?: number; offset?: number;
}) {
  return httpsCallable<typeof data, {
    sessions: Array<{
      id: string; contactId: string; contactName: string; contactPhone: string;
      direction: string; status: string; durationSeconds: number | null;
      recordingUrl: string | null; transcriptText: string | null;
      sentimentScore: number | null; sentimentLabel: string | null;
      aiCoachingNotes: string | null; assignedTo: string;
      vonageSessionId: string | null;
      startedAt: unknown; endedAt: unknown; createdAt: unknown; updatedAt: unknown;
    }>; total: number;
  }>(functions(), 'commListCallSessions')(data ?? {});
}

export function callCommGetCallSession(data: { callSessionId: string }) {
  return httpsCallable<typeof data, {
    id: string; contactId: string; contactName: string; contactPhone: string;
    direction: string; status: string; durationSeconds: number | null;
    recordingUrl: string | null; transcriptText: string | null;
    sentimentScore: number | null; sentimentLabel: string | null;
    aiCoachingNotes: string | null; assignedTo: string;
    vonageSessionId: string | null;
    startedAt: unknown; endedAt: unknown; createdAt: unknown; updatedAt: unknown;
  }>(functions(), 'commGetCallSession')(data);
}

// ---------------------------------------------------------------------------
// Communication — Agent Status
// ---------------------------------------------------------------------------

export function callCommUpdateAgentStatus(data: { status: 'available' | 'away' | 'offline' }) {
  return httpsCallable<typeof data, { success: boolean }>(
    functions(), 'commUpdateAgentStatus',
  )(data);
}

export function callCommListAgentStatuses() {
  return httpsCallable<Record<string, never>, {
    agents: Array<{
      userId: string; status: string;
      currentCallSessionId: string | null;
      dailyCallCount: number; dailyTalkTimeSeconds: number;
      lastActivityAt: unknown;
    }>;
  }>(functions(), 'commListAgentStatuses')({});
}
