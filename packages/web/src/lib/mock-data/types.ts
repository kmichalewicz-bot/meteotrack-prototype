import type { GeoPolygon } from '@meteotrack/shared-kernel';

export type OperatingMode = 'auto-pilot' | 'agronom' | 'copilot';
export type SoilClass = 'bardzo_niska' | 'niska' | 'srednia' | 'wysoka' | 'bardzo_wysoka';
export type PhClass = 'bardzo_kwasny' | 'kwasny' | 'lekko_kwasny' | 'obojetny' | 'zasadowy';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertType = 'weather' | 'application_window' | 'compliance' | 'soil' | 'market';
export type PlanStatus = 'active' | 'draft' | 'completed';
export type PlanStrategy = 'yield_max' | 'cost_efficiency' | 'drought_resilience' | 'regenerative';
export type WeatherCondition = 'sunny' | 'partly_cloudy' | 'cloudy' | 'rain' | 'snow' | 'fog';

// ---------------------------------------------------------------------------
// Profil Gleby (Soil Intelligence) types
// ---------------------------------------------------------------------------

export type CecClass = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
export type SoilGrade = 'A' | 'B' | 'C' | 'D' | 'E';
export type DeviationSeverity = 'optimal' | 'minor' | 'moderate' | 'severe';
export type DegradationType = 'ca_dominance' | 'mg_deficiency' | 'k_deficiency' | 'na_toxicity' | 'cec_decline' | 'om_decline' | 'ph_drift';
export type WarningSeverity = 'info' | 'warning' | 'critical';
export type AnalysisFramework = 'bcsr' | 'sufficiency_level';
export type ScenarioStrategy = PlanStrategy;

/** Cation saturation percentages from CEC analysis */
export interface CationSaturationData {
  calcium_pct: number;
  magnesium_pct: number;
  potassium_pct: number;
  sodium_pct: number;
  hydrogen_pct: number;
}

/** Deviation of a single cation from ideal range */
export interface CationDeviation {
  parameter: 'Ca' | 'Mg' | 'K' | 'Na';
  actual_pct: number;
  ideal_min_pct: number;
  ideal_max_pct: number;
  deviation_pct: number;
  severity: DeviationSeverity;
  financial_impact_pln_ha: number | null;
}

/** Sample point with GPS + CEC data */
export interface SoilSamplePoint {
  id: string;
  field_id: string;
  sample_number: number;
  location: { lat: number; lng: number };
  cec_me_per_100g: number;
  cation_saturation: CationSaturationData;
  ph_kcl: number;
  phosphorus_mg: number;
  potassium_mg: number;
  magnesium_mg: number;
  organic_matter_pct: number;
  collected_at: string;
}

/** CEC-based management zone */
export interface CecZoneData {
  id: string;
  field_id: string;
  zone_name: string;
  avg_cec: number;
  cec_class: CecClass;
  avg_cation_saturation: CationSaturationData;
  sample_point_ids: string[];
  dosage_strategy: 'frequent_small' | 'standard' | 'large_single';
  area_hectares: number;
  boundary?: { type: 'Polygon'; coordinates: number[][][] } | null;
}

/** Composite soil health score */
export interface SoilHealthScoreData {
  numeric_score: number;
  grade: SoilGrade;
  cec_balance_score: number;
  ph_optimality_score: number;
  macronutrient_score: number;
  organic_matter_score: number;
  spatial_uniformity_score: number;
  trend_score: number;
  regional_percentile: number | null;
}

/** Degradation warning */
export interface DegradationWarningData {
  id: string;
  field_id: string;
  type: DegradationType;
  severity: WarningSeverity;
  title_pl: string;
  description_pl: string;
  current_value: number;
  threshold_value: number;
  estimated_cost_pln_ha: number;
  detected_at: string;
  acknowledged_at: string | null;
}

/** Recovery plan step */
export interface RecoveryPlanStep {
  season_offset: number;
  season_label: string;
  products: { product_name: string; dose_kg_ha: number; application_timing: string; cost_pln_ha: number }[];
  expected_outcome: string;
  retest_recommended: boolean;
}

/** Recovery plan */
export interface RecoveryPlanData {
  id: string;
  field_id: string;
  degradation_type: DegradationType;
  diagnosis_pl: string;
  target_description: string;
  steps: RecoveryPlanStep[];
  total_cost_pln_ha: number;
  total_duration_seasons: number;
  financial_impact: {
    correction_cost_pln_ha: number;
    estimated_yield_gain_dt_ha: number;
    estimated_revenue_gain_pln_ha: number;
    net_benefit_pln_ha: number;
    roi_pct: number;
    payback_seasons: number;
  };
  created_at: string;
}

/** Optimization scenario */
export interface OptimizationScenarioData {
  id: string;
  field_id: string;
  strategy: ScenarioStrategy;
  strategy_label_pl: string;
  crop_name: string;
  season: string;
  products: { product_name: string; product_id: string | null; dose_kg_ha: number; cost_pln_ha: number; application_month: number; application_label: string }[];
  total_cost_pln_ha: number;
  estimated_yield_dt_ha: number;
  estimated_yield_change_dt_ha: number;
  roi_pct: number;
  risk_level: 'low' | 'medium' | 'high';
  application_timeline: { month: number; label: string; products: string[] }[];
  created_at: string;
}

/** AI narrative insight */
export interface NarrativeInsightData {
  headline: string;
  full_narrative: string | null;
  crop_specific_narrative: string | null;
  crop_name: string | null;
  generated_at: string;
}

/** Full Profil Gleby (Soil Intelligence) analysis for a field */
export interface SoilAnalysisData {
  id: string;
  field_id: string;
  field_name: string;
  lab_name: string;
  sampled_at: string;
  framework: AnalysisFramework;

  // Raw soil test (backward-compatible with SoilTestResult)
  ph_kcl: number;
  ph_class: PhClass;
  phosphorus_mg: number;
  p_class: SoilClass;
  potassium_mg: number;
  k_class: SoilClass;
  magnesium_mg: number;
  mg_class: SoilClass;
  organic_matter_pct: number;

  // CEC / Sorption complex
  cec_me_per_100g: number;
  cec_class: CecClass;
  cation_saturation: CationSaturationData;
  deviations: CationDeviation[];
  spatial_variability_cv_pct: number;
  is_mosaic_field: boolean;

  // Computed intelligence
  soil_health_score: SoilHealthScoreData;
  sample_points: SoilSamplePoint[];
  cec_zones: CecZoneData[];
  degradation_warnings: DegradationWarningData[];
  narrative: NarrativeInsightData;
  scenarios: OptimizationScenarioData[];
  recovery_plans: RecoveryPlanData[];

  // Financial
  total_potential_savings_pln_ha: number;
  total_potential_savings_pln_field: number;
}

export interface MockFarm {
  id: string; name: string; owner_name: string;
  location: { lat: number; lng: number; region: string; voivodeship: string; powiat: string };
  total_hectares: number; fields: MockField[]; created_at: string; operating_mode: OperatingMode;
}

/** Pojedyncza dzialka ewidencyjna z pelnymi danymi administracyjnymi */
export interface Parcel {
  number: string;       // "124/3"
  obreb: string;        // "Rabowice"
  gmina: string;        // "Swarzedz"
  powiat: string;       // "poznanski"
  teryt: string;        // "3021095"
  area_ha: number;      // 8.5
}

export interface MockField {
  id: string; name: string; area_ha: number; crop: string; crop_variety: string;
  previous_crop: string; planned_crop?: string; soil_type: string; color: string;
  farm_id?: string;
  /** Cadastral parcels — a field can span multiple parcels across different administrative units */
  parcels?: Parcel[];
  /** GeoJSON polygon boundary of the field */
  boundary?: GeoPolygon | null;
}

export interface SoilTestResult {
  field_id: string; field_name: string; sampled_at: string; lab_name: string;
  ph_kcl: number; ph_class: PhClass;
  phosphorus_mg: number; p_class: SoilClass;
  potassium_mg: number; k_class: SoilClass;
  magnesium_mg: number; mg_class: SoilClass;
  cec_cmol: number; organic_matter_pct: number;
}

export interface WeatherDay {
  date: string; day_name: string; temp_min: number; temp_max: number;
  humidity_pct: number; precipitation_mm: number; wind_kmh: number;
  condition: WeatherCondition; frost_risk: boolean;
}

export interface FertilizationPlan {
  id: string; field_id: string; field_name: string; status: PlanStatus;
  strategy: PlanStrategy; crop: string;
  products: { name: string; dose_kg_ha: number; cost_pln_ha: number }[];
  total_cost_pln: number; total_cost_per_ha: number; estimated_roi_pct: number;
  application_window: { start: string; end: string };
}

export interface Alert {
  id: string; type: AlertType; severity: AlertSeverity;
  title: string; description: string; field_id?: string; created_at: string;
  action_label?: string; action_url?: string;
}

export interface FinancialSummary {
  season: string; total_cost_pln: number; total_revenue_pln: number;
  savings_from_optimization_pln: number; savings_per_ha: number; trend_vs_last_season_pct: number;
  fields: { field_id: string; field_name: string; cost_pln: number; revenue_pln: number; roi_pct: number }[];
}

export interface ComplianceStatus {
  ekoschema_eligible: boolean; ekoschema_enrolled: string[]; ekoschema_available: string[];
  nitrogen_limit_kg_ha: number; nitrogen_applied_kg_ha: number; nitrogen_remaining_kg_ha: number;
  cross_compliance_status: 'compliant' | 'at_risk' | 'non_compliant';
  green_deal_readiness_pct: number;
  next_deadline: { name: string; date: string; days_remaining: number };
}

export interface RegionalBenchmark {
  metric: string; user_value: number; regional_avg: number; percentile: number; unit: string;
}

export interface CopilotMessage {
  id: string; role: 'user' | 'assistant'; content: string; timestamp: string;
}

// ---------------------------------------------------------------------------
// Crop rotation
// ---------------------------------------------------------------------------

export type CropGroup = 'cereals' | 'oilseeds' | 'root_crops' | 'legumes' | 'grasses' | 'other';

/** Sezon rolniczy: "2024/25" = siew jesien 2024, zbiory lato 2025 */
export type CropSeason = string;

export type SeasonType = 'main' | 'cover' | 'catch' | 'stubble';

export type CropRotationStatus = 'planned' | 'sown' | 'growing' | 'harvested' | 'failed';

/** Workflow status of the entire season plan (all fields in a season) */
export type SeasonPlanStatus = 'draft' | 'review' | 'approved' | 'active' | 'completed';

export interface CropCatalogEntry {
  name: string;
  group: CropGroup;
  isWinter: boolean;
  sowingMonth: number;
  harvestMonth: number;
}

export interface CropVarietyConfig {
  id: string;
  name: string;
  breeder?: string;
  yearRegistered?: number;
  isActive: boolean;
}

export interface CropTypeConfig {
  id: string;
  name: string;
  nameKey: string;
  group: CropGroup;
  isWinter: boolean;
  sowingMonthStart: number;
  sowingMonthEnd: number;
  harvestMonthStart: number;
  harvestMonthEnd: number;
  isActive: boolean;
  sortOrder: number;
  varieties: CropVarietyConfig[];
}

export interface CropRotationEntry {
  id: string;
  field_id: string;
  season: CropSeason;
  seasonType: SeasonType;
  crop: string;
  variety: string;
  cropGroup: CropGroup;
  status: CropRotationStatus;
  sowing_date?: string;
  harvest_date?: string;
  yield_dt_ha?: number;
  notes?: string;
  /** Optional reference to a FieldPartition when field is split for this season */
  partition_id?: string;
}

// ---------------------------------------------------------------------------
// Field Partitions (seasonal field splitting)
// ---------------------------------------------------------------------------

/** A seasonal sub-area of a field, each with its own crop assignment */
export interface FieldPartition {
  id: string;
  field_id: string;
  season: CropSeason;
  label: string;           // "A", "B", "C"
  displayName: string;     // "Pole XYZ — A" (editable)
  areaHectares: number;
  boundary?: { type: 'Polygon'; coordinates: number[][][] } | null;
  centroid?: { latitude: number; longitude: number } | null;
  sortOrder: number;
}

// ---------------------------------------------------------------------------
// COBORU (Centralny Osrodek Badania Odmian Roslin Uprawnych)
// ---------------------------------------------------------------------------

export type CoborQualityClass = 'jakosciowa' | 'chlebowa' | 'pastewna' | 'ogolnouzytkowa';

export interface CoborVariety {
  name: string;
  crop: string; // matches CropCatalogEntry.name
  qualityClass?: CoborQualityClass;
  yearRecommended: number;
  breeder?: string;
  traits: {
    yieldPotential: 1 | 2 | 3 | 4 | 5;
    winterHardiness?: 1 | 2 | 3 | 4 | 5;
    diseaseResistance?: 1 | 2 | 3 | 4 | 5;
    lodgingResistance?: 1 | 2 | 3 | 4 | 5;
    proteinContent?: 1 | 2 | 3 | 4 | 5;
  };
}

export interface CoborRecommendation {
  voivodeship: string; // e.g., 'wielkopolskie'
  crop: string;        // e.g., 'Pszenica ozima'
  varieties: string[]; // variety names
  updatedYear: number;
}

// ---------------------------------------------------------------------------
// Inventory Manager (#34)
// ---------------------------------------------------------------------------

export type InventoryCategory = 'seed' | 'fertilizer' | 'pesticide' | 'fuel' | 'spare_parts' | 'other';
export type MovementDirection = 'in' | 'out';
export type MovementSourceType = 'purchase' | 'production' | 'transfer' | 'adjustment' | 'field_application' | 'refueling';
export type InvoiceImportStatus = 'pending_review' | 'approved' | 'rejected' | 'partially_approved';
export type InvoiceLineStatus = 'matched' | 'review' | 'rejected' | 'manual';

export interface InventoryItem {
  id: string;
  farm_id: string;
  product_name: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  unit_cost: number;
  total_value: number;
  storage_location_id?: string;
  storage_location_name?: string;
  low_stock_threshold?: number;
  batch_number?: string;
  expiry_date?: string;
  supplier_name?: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  farm_id: string;
  inventory_item_id: string;
  product_name: string;
  category: InventoryCategory;
  direction: MovementDirection;
  quantity: number;
  unit: string;
  unit_cost: number;
  source_type: MovementSourceType;
  invoice_number?: string;
  field_id?: string;
  field_name?: string;
  notes?: string;
  created_by: string;
  created_at: string;
}

export interface StorageLocation {
  id: string;
  farm_id: string;
  name: string;
  type: 'warehouse' | 'silo' | 'tank' | 'shed' | 'field_storage';
  capacity?: string;
  item_count: number;
  status?: 'active' | 'archived';
  config_version?: number;
}

export type ConfigRevisionChangeType = 'create' | 'update' | 'archive' | 'restore' | 'rollback';

export interface ConfigRevision {
  id: string;
  version: number;
  created_at: string;
  created_by: string;
  change_type: ConfigRevisionChangeType;
  change_summary: string;
  snapshot: Record<string, unknown>;
}

export interface FuelTank {
  id: string;
  farm_id: string;
  name: string;
  fuel_type: 'diesel' | 'adblue' | 'gasoline' | 'lpg';
  capacity_liters: number;
  current_level_liters: number;
  current_level_pct: number;
  low_level_threshold_pct: number;
  cost_per_liter: number;
  last_reading_date: string;
  status?: 'active' | 'archived';
  config_version?: number;
}

export interface Refueling {
  id: string;
  farm_id: string;
  tank_id: string;
  equipment_id?: string;
  equipment_name: string;
  quantity_liters: number;
  cost_per_liter: number;
  total_cost: number;
  meter_reading?: number;
  meter_unit?: 'mth' | 'km';
  created_by: string;
  created_at: string;
}

export interface InvoiceImport {
  id: string;
  invoice_number: string;
  supplier_name: string;
  supplier_nip?: string;
  invoice_date: string;
  total_gross: number;
  source: 'ksef' | 'ocr' | 'manual';
  ocr_confidence?: number;
  status: InvoiceImportStatus;
  items: InvoiceLineItem[];
}

export interface InvoiceLineItem {
  product_name: string;
  matched_product_name?: string;
  match_confidence?: number;
  quantity: number;
  unit: string;
  unit_price: number;
  total_gross: number;
  status: InvoiceLineStatus;
}

export interface CategorySummary {
  category: InventoryCategory;
  label: string;
  item_count: number;
  total_value: number;
  low_stock_count: number;
}

export interface InventoryAlert {
  id: string;
  type: 'low_stock' | 'expiring' | 'fuel_low';
  severity: 'warning' | 'critical';
  title: string;
  description: string;
  item_id?: string;
}

// ---------------------------------------------------------------------------
// Treatment Manager (#37)
// ---------------------------------------------------------------------------

export type TreatmentCategory = 'CROP_PROTECTION' | 'FERTILIZATION' | 'TILLAGE' | 'SOWING' | 'HARVEST';
export type TreatmentStatus = 'draft' | 'planned' | 'in_progress' | 'completed' | 'cancelled';
export type ProductCategory = 'PPP' | 'FERTILIZER' | 'SEED' | 'OTHER';

export interface TreatmentTypeItem {
  id: string;
  name: string;
  category: TreatmentCategory;
  icon: string;
  color: string;
  requires_product: boolean;
  requires_dosage: boolean;
  requires_sor_compliance: boolean;
  is_active: boolean;
  is_custom: boolean;
  sort_order: number;
}

export interface TreatmentProduct {
  inventory_item_id: string;
  product_name: string;
  category: ProductCategory;
  registration_number: string | null;
  dosage_per_ha: number;
  dosage_unit: string;
  total_quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface TreatmentListItem {
  id: string;
  farm_id: string;
  season_year: number;
  treatment_type_id: string;
  treatment_type_name: string;
  category: TreatmentCategory;
  status: TreatmentStatus;
  field_ids: string[];
  field_names: string[];
  treated_area_ha: number;
  crop_name: string | null;
  bbch_stage: string | null;
  products: TreatmentProduct[];
  total_cost: number;
  cost_per_ha: number;
  operator_name: string | null;
  planned_date: string;
  started_at: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface TreatmentStatusSummary {
  status: TreatmentStatus;
  label: string;
  count: number;
}

export interface TreatmentCategorySummary {
  category: TreatmentCategory;
  label: string;
  count: number;
  total_cost: number;
  total_area_ha: number;
}
