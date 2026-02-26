/**
 * Mock data for Profil Gleby (Soil Intelligence) feature.
 * Based on real lab report from FarmTech Opole, 23.10.2025.
 */
import type {
  SoilAnalysisData,
  SoilSamplePoint,
  CecZoneData,
  DegradationWarningData,
  OptimizationScenarioData,
  RecoveryPlanData,
} from './types';

// ---------------------------------------------------------------------------
// Sample points from FarmTech Opole report -- Pole 4 (9 sample points)
// ---------------------------------------------------------------------------

const pole4SamplePoints: SoilSamplePoint[] = [
  { id: 'sp-4-11', field_id: 'f1', sample_number: 1, location: { lat: 50.6612, lng: 17.9234 }, cec_me_per_100g: 6.6, cation_saturation: { calcium_pct: 85.0, magnesium_pct: 10.5, potassium_pct: 4.1, sodium_pct: 0.4, hydrogen_pct: 0 }, ph_kcl: 6.1, phosphorus_mg: 14.2, potassium_mg: 17.8, magnesium_mg: 6.8, organic_matter_pct: 1.8, collected_at: '2025-10-23' },
  { id: 'sp-4-17', field_id: 'f1', sample_number: 2, location: { lat: 50.6618, lng: 17.9241 }, cec_me_per_100g: 6.9, cation_saturation: { calcium_pct: 87.7, magnesium_pct: 6.7, potassium_pct: 4.9, sodium_pct: 0.7, hydrogen_pct: 0 }, ph_kcl: 6.3, phosphorus_mg: 15.1, potassium_mg: 19.2, magnesium_mg: 5.4, organic_matter_pct: 1.6, collected_at: '2025-10-23' },
  { id: 'sp-4-13', field_id: 'f1', sample_number: 3, location: { lat: 50.6625, lng: 17.9248 }, cec_me_per_100g: 8.2, cation_saturation: { calcium_pct: 90.2, magnesium_pct: 6.2, potassium_pct: 3.1, sodium_pct: 0.4, hydrogen_pct: 0.1 }, ph_kcl: 6.4, phosphorus_mg: 13.8, potassium_mg: 16.5, magnesium_mg: 5.9, organic_matter_pct: 1.9, collected_at: '2025-10-23' },
  { id: 'sp-4-1', field_id: 'f1', sample_number: 4, location: { lat: 50.6632, lng: 17.9255 }, cec_me_per_100g: 11.7, cation_saturation: { calcium_pct: 87.1, magnesium_pct: 8.3, potassium_pct: 4.0, sodium_pct: 0.6, hydrogen_pct: 0 }, ph_kcl: 6.2, phosphorus_mg: 14.8, potassium_mg: 18.5, magnesium_mg: 7.2, organic_matter_pct: 2.1, collected_at: '2025-10-23' },
  { id: 'sp-4-3', field_id: 'f1', sample_number: 5, location: { lat: 50.6639, lng: 17.9262 }, cec_me_per_100g: 14.9, cation_saturation: { calcium_pct: 88.7, magnesium_pct: 8.0, potassium_pct: 2.8, sodium_pct: 0.4, hydrogen_pct: 0.1 }, ph_kcl: 6.5, phosphorus_mg: 16.2, potassium_mg: 20.1, magnesium_mg: 8.1, organic_matter_pct: 2.4, collected_at: '2025-10-23' },
  { id: 'sp-4-5', field_id: 'f1', sample_number: 6, location: { lat: 50.6646, lng: 17.9269 }, cec_me_per_100g: 15.3, cation_saturation: { calcium_pct: 90.8, magnesium_pct: 6.4, potassium_pct: 2.4, sodium_pct: 0.4, hydrogen_pct: 0 }, ph_kcl: 6.6, phosphorus_mg: 17.4, potassium_mg: 21.3, magnesium_mg: 7.8, organic_matter_pct: 2.6, collected_at: '2025-10-23' },
  { id: 'sp-4-9', field_id: 'f1', sample_number: 7, location: { lat: 50.6653, lng: 17.9276 }, cec_me_per_100g: 15.3, cation_saturation: { calcium_pct: 88.8, magnesium_pct: 7.3, potassium_pct: 3.4, sodium_pct: 0.5, hydrogen_pct: 0 }, ph_kcl: 6.3, phosphorus_mg: 15.6, potassium_mg: 19.8, magnesium_mg: 7.5, organic_matter_pct: 2.3, collected_at: '2025-10-23' },
  { id: 'sp-4-15', field_id: 'f1', sample_number: 8, location: { lat: 50.6660, lng: 17.9283 }, cec_me_per_100g: 17.2, cation_saturation: { calcium_pct: 90.1, magnesium_pct: 7.6, potassium_pct: 1.9, sodium_pct: 0.4, hydrogen_pct: 0 }, ph_kcl: 6.7, phosphorus_mg: 18.1, potassium_mg: 22.4, magnesium_mg: 8.9, organic_matter_pct: 2.8, collected_at: '2025-10-23' },
  { id: 'sp-4-7', field_id: 'f1', sample_number: 9, location: { lat: 50.6667, lng: 17.9290 }, cec_me_per_100g: 21.2, cation_saturation: { calcium_pct: 91.5, magnesium_pct: 5.8, potassium_pct: 2.3, sodium_pct: 0.4, hydrogen_pct: 0 }, ph_kcl: 6.8, phosphorus_mg: 19.3, potassium_mg: 23.7, magnesium_mg: 9.2, organic_matter_pct: 3.1, collected_at: '2025-10-23' },
];

// ---------------------------------------------------------------------------
// CEC Zones (3 zones from k-means clustering on CEC values)
// ---------------------------------------------------------------------------

const pole4CecZones: CecZoneData[] = [
  {
    id: 'zone-4-low',
    field_id: 'f1',
    zone_name: 'Strefa A (gleby lekkie)',
    avg_cec: 7.23,
    cec_class: 'low',
    avg_cation_saturation: { calcium_pct: 87.6, magnesium_pct: 7.8, potassium_pct: 4.0, sodium_pct: 0.5, hydrogen_pct: 0.1 },
    sample_point_ids: ['sp-4-11', 'sp-4-17', 'sp-4-13'],
    dosage_strategy: 'frequent_small',
    area_hectares: 14.2,
    boundary: null,
  },
  {
    id: 'zone-4-medium',
    field_id: 'f1',
    zone_name: 'Strefa B (gleby srednie)',
    avg_cec: 14.3,
    cec_class: 'medium',
    avg_cation_saturation: { calcium_pct: 88.2, magnesium_pct: 7.9, potassium_pct: 3.4, sodium_pct: 0.5, hydrogen_pct: 0 },
    sample_point_ids: ['sp-4-1', 'sp-4-3', 'sp-4-5', 'sp-4-9'],
    dosage_strategy: 'standard',
    area_hectares: 18.6,
    boundary: null,
  },
  {
    id: 'zone-4-high',
    field_id: 'f1',
    zone_name: 'Strefa C (gleby ciezkie)',
    avg_cec: 19.2,
    cec_class: 'high',
    avg_cation_saturation: { calcium_pct: 90.8, magnesium_pct: 6.7, potassium_pct: 2.1, sodium_pct: 0.4, hydrogen_pct: 0 },
    sample_point_ids: ['sp-4-15', 'sp-4-7'],
    dosage_strategy: 'large_single',
    area_hectares: 9.2,
    boundary: null,
  },
];

// ---------------------------------------------------------------------------
// Degradation Warnings
// ---------------------------------------------------------------------------

const pole4Warnings: DegradationWarningData[] = [
  {
    id: 'warn-ca-dom',
    field_id: 'f1',
    type: 'ca_dominance',
    severity: 'critical',
    title_pl: 'Dominacja wapnia (Ca 89.9%)',
    description_pl: 'Wapn stanowi srednia 89.9% kompleksu sorpcyjnego -- o 20pp powyzej optimum. Blokuje pobieranie magnezu i potasu, prowadzac do jednostronnosci kationowej. Wstrzymaj wapnowanie na minimum 2 sezony.',
    current_value: 89.9,
    threshold_value: 80,
    estimated_cost_pln_ha: 580,
    detected_at: '2025-10-25',
    acknowledged_at: null,
  },
  {
    id: 'warn-mg-def',
    field_id: 'f1',
    type: 'mg_deficiency',
    severity: 'warning',
    title_pl: 'Niedobor magnezu (Mg 7.4%)',
    description_pl: 'Magnez na poziomie 7.4% -- ponizej 10% progu optymalnego. Niezaleznie od miejsca poboru, cale pole wykazuje deficyt Mg. Ryzyko chlorozy i obnizenia plonu zboz o 0.3-0.6 t/ha.',
    current_value: 7.4,
    threshold_value: 10,
    estimated_cost_pln_ha: 380,
    detected_at: '2025-10-25',
    acknowledged_at: null,
  },
  {
    id: 'warn-k-def',
    field_id: 'f1',
    type: 'k_deficiency',
    severity: 'warning',
    title_pl: 'Niedobor potasu (K 3.2%)',
    description_pl: 'Potas na poziomie 3.2% -- w dolnym zakresie normy (2-5%). Wiekszosc probek poniżej 4%. Przy niskim CEC latwo wymywany. Zalecane nawozenie potasowe jesienia.',
    current_value: 3.2,
    threshold_value: 5,
    estimated_cost_pln_ha: 280,
    detected_at: '2025-10-25',
    acknowledged_at: null,
  },
];

// ---------------------------------------------------------------------------
// Recovery Plans
// ---------------------------------------------------------------------------

const pole4RecoveryPlans: RecoveryPlanData[] = [
  {
    id: 'rp-mg-def',
    field_id: 'f1',
    degradation_type: 'mg_deficiency',
    diagnosis_pl: 'Magnez stanowi srednio zaledwie 7.4% kompleksu sorpcyjnego, co jest ponizej 10% progu optymalnego wg BCSR. Przy dominacji wapnia (89.9%), gleba aktywnie blokuje pobieranie Mg przez rosliny.',
    target_description: 'Mg z 7.4% do 12-15% w ciagu 2-3 sezonow',
    steps: [
      {
        season_offset: 0,
        season_label: '2025/26 (jesien)',
        products: [
          { product_name: 'Kizeryt (siarczan magnezu 25% MgO)', dose_kg_ha: 200, application_timing: 'Jesien, przed orka', cost_pln_ha: 240 },
        ],
        expected_outcome: 'Mg% z 7.4% do ~9-10%',
        retest_recommended: false,
      },
      {
        season_offset: 1,
        season_label: '2026/27 (wiosna)',
        products: [
          { product_name: 'Kizeryt (siarczan magnezu 25% MgO)', dose_kg_ha: 150, application_timing: 'Wiosna, poglowne przed BBCH 30', cost_pln_ha: 180 },
        ],
        expected_outcome: 'Mg% z ~10% do ~12%',
        retest_recommended: true,
      },
      {
        season_offset: 2,
        season_label: '2027/28',
        products: [
          { product_name: 'Kizeryt (dawka podtrzymujaca)', dose_kg_ha: 100, application_timing: 'Wiosna', cost_pln_ha: 120 },
        ],
        expected_outcome: 'Stabilizacja Mg% na 12-15%',
        retest_recommended: true,
      },
    ],
    total_cost_pln_ha: 540,
    total_duration_seasons: 3,
    financial_impact: {
      correction_cost_pln_ha: 540,
      estimated_yield_gain_dt_ha: 4.5,
      estimated_revenue_gain_pln_ha: 1350,
      net_benefit_pln_ha: 810,
      roi_pct: 150,
      payback_seasons: 1,
    },
    created_at: '2025-10-25',
  },
];

// ---------------------------------------------------------------------------
// Optimization Scenarios
// ---------------------------------------------------------------------------

const pole4Scenarios: OptimizationScenarioData[] = [
  {
    id: 'scen-yield-max',
    field_id: 'f1',
    strategy: 'yield_max',
    strategy_label_pl: 'Maksymalny plon',
    crop_name: 'Pszenica ozima',
    season: '2026/27',
    products: [
      { product_name: 'Kizeryt (MgSO4)', product_id: null, dose_kg_ha: 200, cost_pln_ha: 240, application_month: 3, application_label: 'Marzec' },
      { product_name: 'KornKali (K2O 40%)', product_id: null, dose_kg_ha: 150, cost_pln_ha: 320, application_month: 2, application_label: 'Luty' },
      { product_name: 'RSM 32% (N)', product_id: null, dose_kg_ha: 300, cost_pln_ha: 408, application_month: 3, application_label: 'Marzec' },
      { product_name: 'Polifoska 6-20-30', product_id: null, dose_kg_ha: 200, cost_pln_ha: 380, application_month: 9, application_label: 'Wrzesien' },
    ],
    total_cost_pln_ha: 1348,
    estimated_yield_dt_ha: 72,
    estimated_yield_change_dt_ha: 8.5,
    roi_pct: 38,
    risk_level: 'medium',
    application_timeline: [
      { month: 2, label: 'Luty', products: ['KornKali'] },
      { month: 3, label: 'Marzec', products: ['Kizeryt', 'RSM 32%'] },
      { month: 9, label: 'Wrzesien', products: ['Polifoska'] },
    ],
    created_at: '2025-10-25',
  },
  {
    id: 'scen-cost-eff',
    field_id: 'f1',
    strategy: 'cost_efficiency',
    strategy_label_pl: 'Optymalizacja kosztow',
    crop_name: 'Pszenica ozima',
    season: '2026/27',
    products: [
      { product_name: 'Kizeryt (MgSO4)', product_id: null, dose_kg_ha: 150, cost_pln_ha: 180, application_month: 3, application_label: 'Marzec' },
      { product_name: 'Sol potasowa 60%', product_id: null, dose_kg_ha: 100, cost_pln_ha: 180, application_month: 10, application_label: 'Pazdziernik' },
      { product_name: 'Saletrzak 27%', product_id: null, dose_kg_ha: 250, cost_pln_ha: 275, application_month: 3, application_label: 'Marzec' },
    ],
    total_cost_pln_ha: 635,
    estimated_yield_dt_ha: 67,
    estimated_yield_change_dt_ha: 3.5,
    roi_pct: 65,
    risk_level: 'low',
    application_timeline: [
      { month: 3, label: 'Marzec', products: ['Kizeryt', 'Saletrzak'] },
      { month: 10, label: 'Pazdziernik', products: ['Sol potasowa'] },
    ],
    created_at: '2025-10-25',
  },
  {
    id: 'scen-drought',
    field_id: 'f1',
    strategy: 'drought_resilience',
    strategy_label_pl: 'Odpornosc na susze',
    crop_name: 'Pszenica ozima',
    season: '2026/27',
    products: [
      { product_name: 'Kizeryt (MgSO4)', product_id: null, dose_kg_ha: 200, cost_pln_ha: 240, application_month: 3, application_label: 'Marzec' },
      { product_name: 'KornKali (K2O 40%)', product_id: null, dose_kg_ha: 200, cost_pln_ha: 428, application_month: 10, application_label: 'Pazdziernik' },
      { product_name: 'Saletrzak 27%', product_id: null, dose_kg_ha: 200, cost_pln_ha: 220, application_month: 3, application_label: 'Marzec' },
    ],
    total_cost_pln_ha: 888,
    estimated_yield_dt_ha: 68,
    estimated_yield_change_dt_ha: 4.5,
    roi_pct: 42,
    risk_level: 'low',
    application_timeline: [
      { month: 3, label: 'Marzec', products: ['Kizeryt', 'Saletrzak'] },
      { month: 10, label: 'Pazdziernik', products: ['KornKali'] },
    ],
    created_at: '2025-10-25',
  },
  {
    id: 'scen-regen',
    field_id: 'f1',
    strategy: 'regenerative',
    strategy_label_pl: 'Regeneracja gleby',
    crop_name: 'Pszenica ozima',
    season: '2026/27',
    products: [
      { product_name: 'Kizeryt (MgSO4)', product_id: null, dose_kg_ha: 150, cost_pln_ha: 180, application_month: 3, application_label: 'Marzec' },
      { product_name: 'Obornik (20 t/ha)', product_id: null, dose_kg_ha: 20000, cost_pln_ha: 600, application_month: 9, application_label: 'Wrzesien' },
      { product_name: 'Mieszanka poplonowa (gorczyca + facelia)', product_id: null, dose_kg_ha: 15, cost_pln_ha: 120, application_month: 8, application_label: 'Sierpien' },
    ],
    total_cost_pln_ha: 900,
    estimated_yield_dt_ha: 65,
    estimated_yield_change_dt_ha: 1.5,
    roi_pct: 18,
    risk_level: 'low',
    application_timeline: [
      { month: 3, label: 'Marzec', products: ['Kizeryt'] },
      { month: 8, label: 'Sierpien', products: ['Poplon'] },
      { month: 9, label: 'Wrzesien', products: ['Obornik'] },
    ],
    created_at: '2025-10-25',
  },
];

// ---------------------------------------------------------------------------
// Full Soil Analysis -- Pole 4 (main mock, based on FarmTech Opole report)
// ---------------------------------------------------------------------------

export const mockSoilAnalysisPole4: SoilAnalysisData = {
  id: 'sa-pole4',
  field_id: 'f1',
  field_name: 'Pole Zachodnie',
  lab_name: 'FarmTech Opole',
  sampled_at: '2025-10-23',
  framework: 'bcsr',

  // Raw soil test
  ph_kcl: 6.2,
  ph_class: 'lekko_kwasny',
  phosphorus_mg: 14.8,
  p_class: 'srednia',
  potassium_mg: 18.5,
  k_class: 'wysoka',
  magnesium_mg: 7.2,
  mg_class: 'srednia',
  organic_matter_pct: 2.1,

  // CEC / Sorption complex (averages from 9 sample points)
  cec_me_per_100g: 11.85,  // TCEC from FarmTech report
  cec_class: 'medium',
  cation_saturation: {
    calcium_pct: 89.9,
    magnesium_pct: 7.4,
    potassium_pct: 3.2,
    sodium_pct: 0.5,
    hydrogen_pct: 0,  // Derived
  },
  deviations: [
    { parameter: 'Ca', actual_pct: 89.9, ideal_min_pct: 60, ideal_max_pct: 70, deviation_pct: 19.9, severity: 'severe', financial_impact_pln_ha: 580 },
    { parameter: 'Mg', actual_pct: 7.4, ideal_min_pct: 10, ideal_max_pct: 20, deviation_pct: -2.6, severity: 'moderate', financial_impact_pln_ha: 380 },
    { parameter: 'K', actual_pct: 3.2, ideal_min_pct: 2, ideal_max_pct: 5, deviation_pct: 0, severity: 'optimal', financial_impact_pln_ha: null },
    { parameter: 'Na', actual_pct: 0.5, ideal_min_pct: 0.5, ideal_max_pct: 3, deviation_pct: 0, severity: 'optimal', financial_impact_pln_ha: null },
  ],
  spatial_variability_cv_pct: 52,
  is_mosaic_field: true,

  // Computed intelligence
  soil_health_score: {
    numeric_score: 56,
    grade: 'C',
    cec_balance_score: 38,    // Poor: severe Ca dominance
    ph_optimality_score: 82,  // Good: pH 6.2 close to optimal
    macronutrient_score: 65,  // Moderate: Mg low
    organic_matter_score: 52, // Below average for loam
    spatial_uniformity_score: 28, // Very poor: CV 52%
    trend_score: 50,          // Neutral (first test, no trend)
    regional_percentile: 42,  // Below average for Opolskie
  },
  sample_points: pole4SamplePoints,
  cec_zones: pole4CecZones,
  degradation_warnings: pole4Warnings,
  narrative: {
    headline: 'Gleba o sredniej pojemnosci sorpcyjnej z silna dominacja wapnia. Niedobor magnezu kosztuje ~380 PLN/ha/rok.',
    full_narrative: 'Pojemnosc sorpcyjna (CEC) na poziomie 11.85 mE/100g wskazuje na glebe o umiarkowanej zdolnosci zatrzymywania skladnikow. Jednak pole wykazuje bardzo duza zmiennosc przestrzenna -- wartosc CEC waha sie od 6.6 do 21.2 mE/100g (roznica ponad 3-krotna), co czyni je polem mozaikowym wymagajacym zarzadzania strefowego.\n\nKompleks sorpcyjny jest zdominowany przez wapn (89.9%), co jest o 20 punktow procentowych powyzej optymalnego poziomu 60-70% (wg BCSR). Ta dominacja blokuje pobieranie magnezu i potasu -- oba pierwiastki utrzymuja sie na granicy deficytu.\n\nKluczowa rekomendacja: Wstrzymaj wapnowanie na 2 sezony. Zastosuj kizeryt (siarczan magnezu) w dawce 200 kg/ha dzielonej na 2 aplikacje (jesien + wiosna). Dla potasu: KornKali 40% w dawce 150 kg/ha przed siewem. Rozważ nawozenie strefowe -- dawki powinny byc zroznicowane miedzy strefami o niskim i wysokim CEC.',
    crop_specific_narrative: 'Dla pszenicy ozimej na tym stanowisku: Optymalne pH: 6.0-6.5 (aktualne 6.2 -- w normie). Zapotrzebowanie na Mg: 30 kg MgO/ha (deficyt w glebie = konieczna suplementacja). Krytyczne okno: aplikacja Mg przed faza BBCH 30 (strzelanie w zdzeblo). K powinien byc uzupelniony jesienia, przed siewem -- sol potasowa lub KornKali.',
    crop_name: 'Pszenica ozima',
    generated_at: '2025-10-25',
  },
  scenarios: pole4Scenarios,
  recovery_plans: pole4RecoveryPlans,

  // Financial summary
  total_potential_savings_pln_ha: 1240,
  total_potential_savings_pln_field: 52080,  // 42 ha * 1240
};

// ---------------------------------------------------------------------------
// Additional field analyses (lighter mock data)
// ---------------------------------------------------------------------------

export const mockSoilAnalysisPole1: SoilAnalysisData = {
  id: 'sa-pole1',
  field_id: 'f2',
  field_name: 'Pole za Lasem',
  lab_name: 'FarmTech Opole',
  sampled_at: '2025-10-23',
  framework: 'bcsr',
  ph_kcl: 6.8, ph_class: 'obojetny',
  phosphorus_mg: 22.1, p_class: 'wysoka',
  potassium_mg: 15.3, k_class: 'srednia',
  magnesium_mg: 9.8, mg_class: 'wysoka',
  organic_matter_pct: 2.8,
  cec_me_per_100g: 5.8,
  cec_class: 'low',
  cation_saturation: { calcium_pct: 80.5, magnesium_pct: 14.6, potassium_pct: 4.3, sodium_pct: 0.6, hydrogen_pct: 0 },
  deviations: [
    { parameter: 'Ca', actual_pct: 80.5, ideal_min_pct: 60, ideal_max_pct: 70, deviation_pct: 10.5, severity: 'moderate', financial_impact_pln_ha: 280 },
    { parameter: 'Mg', actual_pct: 14.6, ideal_min_pct: 10, ideal_max_pct: 20, deviation_pct: 0, severity: 'optimal', financial_impact_pln_ha: null },
    { parameter: 'K', actual_pct: 4.3, ideal_min_pct: 2, ideal_max_pct: 5, deviation_pct: 0, severity: 'optimal', financial_impact_pln_ha: null },
    { parameter: 'Na', actual_pct: 0.6, ideal_min_pct: 0.5, ideal_max_pct: 3, deviation_pct: 0, severity: 'optimal', financial_impact_pln_ha: null },
  ],
  spatial_variability_cv_pct: 12,
  is_mosaic_field: false,
  soil_health_score: {
    numeric_score: 71,
    grade: 'B',
    cec_balance_score: 58,
    ph_optimality_score: 90,
    macronutrient_score: 78,
    organic_matter_score: 68,
    spatial_uniformity_score: 85,
    trend_score: 50,
    regional_percentile: 68,
  },
  sample_points: [
    { id: 'sp-1-13', field_id: 'f2', sample_number: 1, location: { lat: 50.6700, lng: 17.9300 }, cec_me_per_100g: 5.8, cation_saturation: { calcium_pct: 80.5, magnesium_pct: 14.6, potassium_pct: 4.3, sodium_pct: 0.6, hydrogen_pct: 0 }, ph_kcl: 6.8, phosphorus_mg: 22.1, potassium_mg: 15.3, magnesium_mg: 9.8, organic_matter_pct: 2.8, collected_at: '2025-10-23' },
  ],
  cec_zones: [],
  degradation_warnings: [
    { id: 'warn-p1-ca', field_id: 'f2', type: 'ca_dominance', severity: 'warning', title_pl: 'Dominacja wapnia (Ca 80.5%)', description_pl: 'Nadmiar wapnia, ale blizej progu niz Pole 4. Wstrzymaj wapnowanie, uzupelniaj Mg i K.', current_value: 80.5, threshold_value: 80, estimated_cost_pln_ha: 280, detected_at: '2025-10-25', acknowledged_at: null },
  ],
  narrative: {
    headline: 'Gleba lekka o niskiej pojemnosci sorpcyjnej. Dobra rownowaga Mg i K, nadmiar wapnia umiarkowany.',
    full_narrative: null,
    crop_specific_narrative: null,
    crop_name: null,
    generated_at: '2025-10-25',
  },
  scenarios: [],
  recovery_plans: [],
  total_potential_savings_pln_ha: 380,
  total_potential_savings_pln_field: 7600,
};

// ---------------------------------------------------------------------------
// All analyses array
// ---------------------------------------------------------------------------

export const mockSoilAnalyses: SoilAnalysisData[] = [
  mockSoilAnalysisPole4,
  mockSoilAnalysisPole1,
];

// ---------------------------------------------------------------------------
// Helper: CEC class metadata
// ---------------------------------------------------------------------------

export const CEC_CLASS_CONFIG: Record<string, { label: string; color: string; bgColor: string; description: string }> = {
  very_low: { label: 'Bardzo niska', color: '#DC2626', bgColor: '#FEF2F2', description: 'Gleba piaszczysta, czeste male dawki' },
  low: { label: 'Niska', color: '#EA580C', bgColor: '#FFF7ED', description: 'Gleba lekka, dawki dzielone' },
  medium: { label: 'Srednia', color: '#D97706', bgColor: '#FFFBEB', description: 'Standardowe zarzadzanie' },
  high: { label: 'Wysoka', color: '#3D7A3D', bgColor: '#F0FDF4', description: 'Dobra retencja skladnikow' },
  very_high: { label: 'Bardzo wysoka', color: '#1D4ED8', bgColor: '#EFF6FF', description: 'Gleba organiczna/torfowa' },
};

export const SOIL_GRADE_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  A: { label: 'Doskonala', color: '#3D7A3D', bgColor: '#F0FDF4' },
  B: { label: 'Dobra', color: '#65A30D', bgColor: '#F7FEE7' },
  C: { label: 'Przecietna', color: '#D97706', bgColor: '#FFFBEB' },
  D: { label: 'Slaba', color: '#EA580C', bgColor: '#FFF7ED' },
  E: { label: 'Krytyczna', color: '#DC2626', bgColor: '#FEF2F2' },
};
