import type {
  TreatmentTypeItem,
  TreatmentListItem,
  TreatmentStatusSummary,
  TreatmentCategorySummary,
} from './types';

// ---------------------------------------------------------------------------
// Treatment Types (system defaults)
// ---------------------------------------------------------------------------

export const mockTreatmentTypes: TreatmentTypeItem[] = [
  {
    id: 'tt-herbicide', name: 'Oprysk herbicydowy', category: 'CROP_PROTECTION',
    icon: 'spray', color: '#EF4444', requires_product: true, requires_dosage: true,
    requires_sor_compliance: true, is_active: true, is_custom: false, sort_order: 1,
  },
  {
    id: 'tt-fungicide', name: 'Oprysk fungicydowy', category: 'CROP_PROTECTION',
    icon: 'shield', color: '#F97316', requires_product: true, requires_dosage: true,
    requires_sor_compliance: true, is_active: true, is_custom: false, sort_order: 2,
  },
  {
    id: 'tt-insecticide', name: 'Oprysk insektycydowy', category: 'CROP_PROTECTION',
    icon: 'bug', color: '#EAB308', requires_product: true, requires_dosage: true,
    requires_sor_compliance: true, is_active: true, is_custom: false, sort_order: 3,
  },
  {
    id: 'tt-mineral-fert', name: 'Nawozenie mineralne', category: 'FERTILIZATION',
    icon: 'leaf', color: '#22C55E', requires_product: true, requires_dosage: true,
    requires_sor_compliance: false, is_active: true, is_custom: false, sort_order: 4,
  },
  {
    id: 'tt-liming', name: 'Wapnowanie', category: 'FERTILIZATION',
    icon: 'mountain', color: '#D4A574', requires_product: true, requires_dosage: true,
    requires_sor_compliance: false, is_active: true, is_custom: false, sort_order: 5,
  },
  {
    id: 'tt-plowing', name: 'Orka', category: 'TILLAGE',
    icon: 'plow', color: '#92400E', requires_product: false, requires_dosage: false,
    requires_sor_compliance: false, is_active: true, is_custom: false, sort_order: 6,
  },
  {
    id: 'tt-sowing', name: 'Siew', category: 'SOWING',
    icon: 'seedling', color: '#16A34A', requires_product: true, requires_dosage: true,
    requires_sor_compliance: false, is_active: true, is_custom: false, sort_order: 7,
  },
  {
    id: 'tt-harvest', name: 'Zbiory', category: 'HARVEST',
    icon: 'harvest', color: '#CA8A04', requires_product: false, requires_dosage: false,
    requires_sor_compliance: false, is_active: true, is_custom: false, sort_order: 8,
  },
];

// ---------------------------------------------------------------------------
// Treatment List Items (mock data)
// ---------------------------------------------------------------------------

export const mockTreatments: TreatmentListItem[] = [
  {
    id: 'treat-001', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-fungicide', treatment_type_name: 'Oprysk fungicydowy',
    category: 'CROP_PROTECTION', status: 'completed',
    field_ids: ['field-1', 'field-3'], field_names: ['Za lasem', 'Przy drodze'],
    treated_area_ha: 20.6, crop_name: 'Pszenica ozima', bbch_stage: 'BBCH 31',
    products: [{
      inventory_item_id: 'inv-001', product_name: 'Amistar 250 SC', category: 'PPP',
      registration_number: 'R-231/2019', dosage_per_ha: 1.0, dosage_unit: 'l',
      total_quantity: 20.6, unit_cost: 168, total_cost: 3461,
    }],
    total_cost: 3461, cost_per_ha: 168, operator_name: 'Jan Kowalski',
    planned_date: '2026-03-15', started_at: '2026-03-15T08:30:00Z',
    completed_at: '2026-03-15T12:00:00Z', notes: null, created_at: '2026-03-14T18:00:00Z',
  },
  {
    id: 'treat-002', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-mineral-fert', treatment_type_name: 'Nawozenie mineralne',
    category: 'FERTILIZATION', status: 'completed',
    field_ids: ['field-1'], field_names: ['Za lasem'],
    treated_area_ha: 12.5, crop_name: 'Pszenica ozima', bbch_stage: 'BBCH 25',
    products: [{
      inventory_item_id: 'inv-005', product_name: 'Saletra amonowa 34%', category: 'FERTILIZER',
      registration_number: null, dosage_per_ha: 300, dosage_unit: 'kg',
      total_quantity: 3750, unit_cost: 2.1, total_cost: 7875,
    }],
    total_cost: 7875, cost_per_ha: 630, operator_name: 'Jan Kowalski',
    planned_date: '2026-03-12', started_at: '2026-03-12T07:00:00Z',
    completed_at: '2026-03-12T10:30:00Z', notes: null, created_at: '2026-03-11T20:00:00Z',
  },
  {
    id: 'treat-003', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-herbicide', treatment_type_name: 'Oprysk herbicydowy',
    category: 'CROP_PROTECTION', status: 'completed',
    field_ids: ['field-2'], field_names: ['Dolne'],
    treated_area_ha: 15.0, crop_name: 'Pszenica ozima', bbch_stage: 'BBCH 25',
    products: [{
      inventory_item_id: 'inv-003', product_name: 'Atlantis Star', category: 'PPP',
      registration_number: 'R-456/2021', dosage_per_ha: 0.3, dosage_unit: 'l',
      total_quantity: 4.5, unit_cost: 440, total_cost: 1980,
    }],
    total_cost: 1980, cost_per_ha: 132, operator_name: 'Piotr Nowak',
    planned_date: '2026-03-10', started_at: '2026-03-10T14:00:00Z',
    completed_at: '2026-03-10T17:00:00Z', notes: null, created_at: '2026-03-09T12:00:00Z',
  },
  {
    id: 'treat-004', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-plowing', treatment_type_name: 'Orka',
    category: 'TILLAGE', status: 'completed',
    field_ids: ['field-4'], field_names: ['Nowe'],
    treated_area_ha: 8.0, crop_name: null, bbch_stage: null,
    products: [],
    total_cost: 0, cost_per_ha: 0, operator_name: 'Jan Kowalski',
    planned_date: '2026-03-05', started_at: '2026-03-05T09:00:00Z',
    completed_at: '2026-03-05T15:00:00Z', notes: 'Orka jesienna pod kukurydze',
    created_at: '2026-03-04T08:00:00Z',
  },
  {
    id: 'treat-005', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-insecticide', treatment_type_name: 'Oprysk insektycydowy',
    category: 'CROP_PROTECTION', status: 'planned',
    field_ids: ['field-1'], field_names: ['Za lasem'],
    treated_area_ha: 12.5, crop_name: 'Pszenica ozima', bbch_stage: 'BBCH 37',
    products: [{
      inventory_item_id: 'inv-007', product_name: 'Karate Zeon 050 CS', category: 'PPP',
      registration_number: 'R-789/2020', dosage_per_ha: 0.15, dosage_unit: 'l',
      total_quantity: 1.875, unit_cost: 210, total_cost: 394,
    }],
    total_cost: 394, cost_per_ha: 31.5, operator_name: null,
    planned_date: '2026-03-20', started_at: null,
    completed_at: null, notes: null, created_at: '2026-03-16T10:00:00Z',
  },
  {
    id: 'treat-006', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-sowing', treatment_type_name: 'Siew',
    category: 'SOWING', status: 'planned',
    field_ids: ['field-4'], field_names: ['Nowe'],
    treated_area_ha: 8.0, crop_name: 'Kukurydza', bbch_stage: null,
    products: [{
      inventory_item_id: 'inv-010', product_name: 'Nasiona kukurydzy P9911', category: 'SEED',
      registration_number: null, dosage_per_ha: 2.5, dosage_unit: 'js',
      total_quantity: 20, unit_cost: 890, total_cost: 17800,
    }],
    total_cost: 17800, cost_per_ha: 2225, operator_name: null,
    planned_date: '2026-04-15', started_at: null,
    completed_at: null, notes: 'Siew kukurydzy po orce',
    created_at: '2026-03-16T14:00:00Z',
  },
  {
    id: 'treat-007', farm_id: 'farm-001', season_year: 2026,
    treatment_type_id: 'tt-liming', treatment_type_name: 'Wapnowanie',
    category: 'FERTILIZATION', status: 'in_progress',
    field_ids: ['field-2'], field_names: ['Dolne'],
    treated_area_ha: 15.0, crop_name: null, bbch_stage: null,
    products: [{
      inventory_item_id: 'inv-012', product_name: 'Wapno granulowane CaCO3', category: 'FERTILIZER',
      registration_number: null, dosage_per_ha: 2500, dosage_unit: 'kg',
      total_quantity: 37500, unit_cost: 0.35, total_cost: 13125,
    }],
    total_cost: 13125, cost_per_ha: 875, operator_name: 'Jan Kowalski',
    planned_date: '2026-03-18', started_at: '2026-03-18T08:00:00Z',
    completed_at: null, notes: null, created_at: '2026-03-17T15:00:00Z',
  },
];

// ---------------------------------------------------------------------------
// Summary statistics
// ---------------------------------------------------------------------------

export const mockTreatmentStatusSummaries: TreatmentStatusSummary[] = [
  { status: 'completed', label: 'Wykonane', count: 4 },
  { status: 'planned', label: 'Zaplanowane', count: 2 },
  { status: 'in_progress', label: 'W trakcie', count: 1 },
  { status: 'draft', label: 'Szkice', count: 0 },
  { status: 'cancelled', label: 'Anulowane', count: 0 },
];

export const mockTreatmentCategorySummaries: TreatmentCategorySummary[] = [
  { category: 'CROP_PROTECTION', label: 'Ochrona roslin', count: 3, total_cost: 5835, total_area_ha: 48.1 },
  { category: 'FERTILIZATION', label: 'Nawozenie', count: 2, total_cost: 21000, total_area_ha: 27.5 },
  { category: 'TILLAGE', label: 'Uprawa gleby', count: 1, total_cost: 0, total_area_ha: 8.0 },
  { category: 'SOWING', label: 'Siew', count: 1, total_cost: 17800, total_area_ha: 8.0 },
];
