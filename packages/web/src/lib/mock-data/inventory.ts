import type {
  InventoryItem,
  StockMovement,
  StorageLocation,
  FuelTank,
  Refueling,
  InvoiceImport,
  CategorySummary,
  InventoryAlert,
} from './types';

export const mockStorageLocations: StorageLocation[] = [
  { id: 'loc-1', farm_id: 'farm-001', name: 'Magazyn glowny', type: 'warehouse', capacity: '500 m²', item_count: 8 },
  { id: 'loc-2', farm_id: 'farm-001', name: 'Silos A', type: 'silo', capacity: '120 t', item_count: 2 },
  { id: 'loc-3', farm_id: 'farm-001', name: 'Silos B', type: 'silo', capacity: '80 t', item_count: 1 },
  { id: 'loc-4', farm_id: 'farm-001', name: 'Zbiornik ON', type: 'tank', capacity: '5000 l', item_count: 1 },
  { id: 'loc-5', farm_id: 'farm-001', name: 'Wiata maszynowa', type: 'shed', capacity: '200 m²', item_count: 3 },
  { id: 'loc-6', farm_id: 'farm-001', name: 'Skladowisko polowe', type: 'field_storage', item_count: 1 },
];

export const mockInventoryItems: InventoryItem[] = [
  { id: 'inv-1', farm_id: 'farm-001', product_name: 'Pszenica ozima Artist', category: 'seed', quantity: 2400, unit: 'kg', unit_cost: 2.8, total_value: 6720, storage_location_id: 'loc-2', storage_location_name: 'Silos A', low_stock_threshold: 500, batch_number: 'LOT-2025-001', supplier_name: 'Hodowla Roslin Smolice', updated_at: '2025-10-15T08:30:00Z' },
  { id: 'inv-2', farm_id: 'farm-001', product_name: 'Rzepak ozimy DK Exstorm', category: 'seed', quantity: 180, unit: 'kg', unit_cost: 48, total_value: 8640, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 50, batch_number: 'LOT-2025-002', supplier_name: 'Dekalb', updated_at: '2025-09-20T14:00:00Z' },
  { id: 'inv-3', farm_id: 'farm-001', product_name: 'Polifoska 6-20-30', category: 'fertilizer', quantity: 3200, unit: 'kg', unit_cost: 3.1, total_value: 9920, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 1000, supplier_name: 'Grupa Azoty', updated_at: '2025-10-01T10:00:00Z' },
  { id: 'inv-4', farm_id: 'farm-001', product_name: 'Saletra amonowa 34%', category: 'fertilizer', quantity: 5600, unit: 'kg', unit_cost: 2.2, total_value: 12320, storage_location_id: 'loc-3', storage_location_name: 'Silos B', low_stock_threshold: 2000, supplier_name: 'Grupa Azoty', updated_at: '2025-10-10T09:15:00Z' },
  { id: 'inv-5', farm_id: 'farm-001', product_name: 'Mocznik 46%', category: 'fertilizer', quantity: 1800, unit: 'kg', unit_cost: 2.5, total_value: 4500, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 800, supplier_name: 'Anwil', updated_at: '2025-09-25T11:30:00Z' },
  { id: 'inv-6', farm_id: 'farm-001', product_name: 'Atlantis Star 12 OD', category: 'pesticide', quantity: 15, unit: 'l', unit_cost: 380, total_value: 5700, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 5, batch_number: 'HRB-2025-A12', expiry_date: '2026-12-31', supplier_name: 'Bayer', updated_at: '2025-10-05T13:00:00Z' },
  { id: 'inv-7', farm_id: 'farm-001', product_name: 'Roundup PowerFlex', category: 'pesticide', quantity: 40, unit: 'l', unit_cost: 42, total_value: 1680, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 10, expiry_date: '2026-06-30', supplier_name: 'Monsanto', updated_at: '2025-09-18T07:45:00Z' },
  { id: 'inv-8', farm_id: 'farm-001', product_name: 'Prosaro 250 EC', category: 'pesticide', quantity: 8, unit: 'l', unit_cost: 210, total_value: 1680, storage_location_id: 'loc-1', storage_location_name: 'Magazyn glowny', low_stock_threshold: 3, expiry_date: '2027-03-15', supplier_name: 'Bayer', updated_at: '2025-10-02T16:20:00Z' },
  { id: 'inv-9', farm_id: 'farm-001', product_name: 'Diesel (ON)', category: 'fuel', quantity: 3200, unit: 'l', unit_cost: 5.89, total_value: 18848, storage_location_id: 'loc-4', storage_location_name: 'Zbiornik ON', low_stock_threshold: 800, updated_at: '2025-10-16T06:00:00Z' },
  { id: 'inv-10', farm_id: 'farm-001', product_name: 'AdBlue', category: 'fuel', quantity: 450, unit: 'l', unit_cost: 3.2, total_value: 1440, storage_location_id: 'loc-4', storage_location_name: 'Zbiornik ON', low_stock_threshold: 100, updated_at: '2025-10-14T12:00:00Z' },
  { id: 'inv-11', farm_id: 'farm-001', product_name: 'Filtr oleju JD RE509672', category: 'spare_parts', quantity: 4, unit: 'szt', unit_cost: 85, total_value: 340, storage_location_id: 'loc-5', storage_location_name: 'Wiata maszynowa', low_stock_threshold: 2, supplier_name: 'John Deere Dealer', updated_at: '2025-09-30T08:00:00Z' },
  { id: 'inv-12', farm_id: 'farm-001', product_name: 'Filtr powietrza JD AL172780', category: 'spare_parts', quantity: 2, unit: 'szt', unit_cost: 210, total_value: 420, storage_location_id: 'loc-5', storage_location_name: 'Wiata maszynowa', low_stock_threshold: 1, supplier_name: 'John Deere Dealer', updated_at: '2025-09-30T08:00:00Z' },
  { id: 'inv-13', farm_id: 'farm-001', product_name: 'Pasek klinowy Fendt 724', category: 'spare_parts', quantity: 1, unit: 'szt', unit_cost: 320, total_value: 320, storage_location_id: 'loc-5', storage_location_name: 'Wiata maszynowa', low_stock_threshold: 1, supplier_name: 'Fendt Service', updated_at: '2025-10-08T10:30:00Z' },
  { id: 'inv-14', farm_id: 'farm-001', product_name: 'Sznurek do prasy 200m', category: 'other', quantity: 12, unit: 'szt', unit_cost: 145, total_value: 1740, storage_location_id: 'loc-6', storage_location_name: 'Skladowisko polowe', low_stock_threshold: 4, updated_at: '2025-08-20T15:00:00Z' },
  { id: 'inv-15', farm_id: 'farm-001', product_name: 'Olej hydrauliczny HLP 46', category: 'other', quantity: 60, unit: 'l', unit_cost: 18, total_value: 1080, storage_location_id: 'loc-5', storage_location_name: 'Wiata maszynowa', low_stock_threshold: 20, updated_at: '2025-10-12T14:00:00Z' },
  { id: 'inv-16', farm_id: 'farm-001', product_name: 'Smar wielofunkcyjny EP2', category: 'other', quantity: 8, unit: 'kg', unit_cost: 24, total_value: 192, storage_location_id: 'loc-5', storage_location_name: 'Wiata maszynowa', low_stock_threshold: 3, updated_at: '2025-10-11T09:00:00Z' },
];

export const mockStockMovements: StockMovement[] = [
  { id: 'mov-1', farm_id: 'farm-001', inventory_item_id: 'inv-3', product_name: 'Polifoska 6-20-30', category: 'fertilizer', direction: 'in', quantity: 3200, unit: 'kg', unit_cost: 3.1, source_type: 'purchase', invoice_number: 'FV/2025/0341', notes: 'Dostawa jesienna', created_by: 'Jan Kowalski', created_at: '2025-10-01T10:00:00Z' },
  { id: 'mov-2', farm_id: 'farm-001', inventory_item_id: 'inv-4', product_name: 'Saletra amonowa 34%', category: 'fertilizer', direction: 'in', quantity: 6000, unit: 'kg', unit_cost: 2.2, source_type: 'purchase', invoice_number: 'FV/2025/0342', created_by: 'Jan Kowalski', created_at: '2025-10-10T09:15:00Z' },
  { id: 'mov-3', farm_id: 'farm-001', inventory_item_id: 'inv-4', product_name: 'Saletra amonowa 34%', category: 'fertilizer', direction: 'out', quantity: 400, unit: 'kg', unit_cost: 2.2, source_type: 'field_application', field_name: 'Pole za stodola', notes: 'Nawozenie ozimin', created_by: 'Piotr Nowak', created_at: '2025-10-12T07:30:00Z' },
  { id: 'mov-4', farm_id: 'farm-001', inventory_item_id: 'inv-9', product_name: 'Diesel (ON)', category: 'fuel', direction: 'in', quantity: 2000, unit: 'l', unit_cost: 5.89, source_type: 'purchase', invoice_number: 'FV/2025/0350', created_by: 'Jan Kowalski', created_at: '2025-10-14T11:00:00Z' },
  { id: 'mov-5', farm_id: 'farm-001', inventory_item_id: 'inv-9', product_name: 'Diesel (ON)', category: 'fuel', direction: 'out', quantity: 120, unit: 'l', unit_cost: 5.89, source_type: 'refueling', notes: 'JD 6130R - orka', created_by: 'Piotr Nowak', created_at: '2025-10-15T06:45:00Z' },
  { id: 'mov-6', farm_id: 'farm-001', inventory_item_id: 'inv-6', product_name: 'Atlantis Star 12 OD', category: 'pesticide', direction: 'in', quantity: 15, unit: 'l', unit_cost: 380, source_type: 'purchase', invoice_number: 'FV/2025/0355', created_by: 'Jan Kowalski', created_at: '2025-10-05T13:00:00Z' },
  { id: 'mov-7', farm_id: 'farm-001', inventory_item_id: 'inv-1', product_name: 'Pszenica ozima Artist', category: 'seed', direction: 'out', quantity: 600, unit: 'kg', unit_cost: 2.8, source_type: 'field_application', field_name: 'Zagajnik 12ha', notes: 'Siew jesienny', created_by: 'Piotr Nowak', created_at: '2025-10-08T08:00:00Z' },
  { id: 'mov-8', farm_id: 'farm-001', inventory_item_id: 'inv-15', product_name: 'Olej hydrauliczny HLP 46', category: 'other', direction: 'out', quantity: 20, unit: 'l', unit_cost: 18, source_type: 'adjustment', notes: 'Wymiana oleju - Fendt 724', created_by: 'Marek Zielinski', created_at: '2025-10-13T14:30:00Z' },
];

export const mockFuelTanks: FuelTank[] = [
  { id: 'tank-1', farm_id: 'farm-001', name: 'Zbiornik ON glowny', fuel_type: 'diesel', capacity_liters: 5000, current_level_liters: 3200, current_level_pct: 64, low_level_threshold_pct: 20, cost_per_liter: 5.89, last_reading_date: '2025-10-16T06:00:00Z' },
  { id: 'tank-2', farm_id: 'farm-001', name: 'Zbiornik AdBlue', fuel_type: 'adblue', capacity_liters: 1000, current_level_liters: 450, current_level_pct: 45, low_level_threshold_pct: 15, cost_per_liter: 3.2, last_reading_date: '2025-10-14T12:00:00Z' },
  { id: 'tank-3', farm_id: 'farm-001', name: 'Zbiornik benzyna', fuel_type: 'gasoline', capacity_liters: 500, current_level_liters: 85, current_level_pct: 17, low_level_threshold_pct: 20, cost_per_liter: 6.45, last_reading_date: '2025-10-15T10:00:00Z' },
];

export const mockRefuelings: Refueling[] = [
  { id: 'ref-1', farm_id: 'farm-001', tank_id: 'tank-1', equipment_name: 'JD 6130R', quantity_liters: 120, cost_per_liter: 5.89, total_cost: 706.80, meter_reading: 4521, meter_unit: 'mth', created_by: 'Piotr Nowak', created_at: '2025-10-15T06:45:00Z' },
  { id: 'ref-2', farm_id: 'farm-001', tank_id: 'tank-1', equipment_name: 'Fendt 724 Vario', quantity_liters: 180, cost_per_liter: 5.89, total_cost: 1060.20, meter_reading: 3285, meter_unit: 'mth', created_by: 'Marek Zielinski', created_at: '2025-10-14T07:00:00Z' },
  { id: 'ref-3', farm_id: 'farm-001', tank_id: 'tank-1', equipment_name: 'New Holland T7.270', quantity_liters: 200, cost_per_liter: 5.89, total_cost: 1178.00, meter_reading: 2140, meter_unit: 'mth', created_by: 'Piotr Nowak', created_at: '2025-10-13T06:30:00Z' },
  { id: 'ref-4', farm_id: 'farm-001', tank_id: 'tank-2', equipment_name: 'Fendt 724 Vario', quantity_liters: 25, cost_per_liter: 3.2, total_cost: 80.00, created_by: 'Marek Zielinski', created_at: '2025-10-14T07:05:00Z' },
  { id: 'ref-5', farm_id: 'farm-001', tank_id: 'tank-3', equipment_name: 'Samochod sluzbowy', quantity_liters: 45, cost_per_liter: 6.45, total_cost: 290.25, meter_reading: 87420, meter_unit: 'km', created_by: 'Jan Kowalski', created_at: '2025-10-12T16:00:00Z' },
];

export const mockInvoiceImports: InvoiceImport[] = [
  {
    id: 'imp-1', invoice_number: 'FV/2025/0341', supplier_name: 'Grupa Azoty S.A.', supplier_nip: '8133070377', invoice_date: '2025-10-01', total_gross: 12160, source: 'ksef', status: 'approved',
    items: [
      { product_name: 'Polifoska 6-20-30 (3200 kg)', matched_product_name: 'Polifoska 6-20-30', match_confidence: 0.98, quantity: 3200, unit: 'kg', unit_price: 3.1, total_gross: 9920, status: 'matched' },
      { product_name: 'Transport', quantity: 1, unit: 'usl', unit_price: 2240, total_gross: 2240, status: 'manual' },
    ],
  },
  {
    id: 'imp-2', invoice_number: 'FV/2025/0355', supplier_name: 'Bayer CropScience', supplier_nip: '5272579440', invoice_date: '2025-10-05', total_gross: 7380, source: 'ksef', status: 'pending_review',
    items: [
      { product_name: 'Atlantis Star 12 OD 15l', matched_product_name: 'Atlantis Star 12 OD', match_confidence: 0.95, quantity: 15, unit: 'l', unit_price: 380, total_gross: 5700, status: 'matched' },
      { product_name: 'Prosaro EC 250ml x4', matched_product_name: 'Prosaro 250 EC', match_confidence: 0.82, quantity: 4, unit: 'l', unit_price: 210, total_gross: 840, status: 'review' },
      { product_name: 'Input Triple 5l', quantity: 5, unit: 'l', unit_price: 168, total_gross: 840, status: 'review' },
    ],
  },
  {
    id: 'imp-3', invoice_number: 'SK/2025/102', supplier_name: 'Stacja Paliw Orlen', invoice_date: '2025-10-14', total_gross: 11780, source: 'ocr', ocr_confidence: 0.91, status: 'pending_review',
    items: [
      { product_name: 'Olej napedowy ON Ekodiesel', matched_product_name: 'Diesel (ON)', match_confidence: 0.88, quantity: 2000, unit: 'l', unit_price: 5.89, total_gross: 11780, status: 'review' },
    ],
  },
];

export const mockCategorySummaries: CategorySummary[] = [
  { category: 'seed', label: 'Nasiona', item_count: 2, total_value: 15360, low_stock_count: 0 },
  { category: 'fertilizer', label: 'Nawozy', item_count: 3, total_value: 26740, low_stock_count: 0 },
  { category: 'pesticide', label: 'Srodki ochrony', item_count: 3, total_value: 9060, low_stock_count: 0 },
  { category: 'fuel', label: 'Paliwo', item_count: 2, total_value: 20288, low_stock_count: 1 },
  { category: 'spare_parts', label: 'Czesci zamienne', item_count: 3, total_value: 1080, low_stock_count: 1 },
  { category: 'other', label: 'Inne', item_count: 3, total_value: 3012, low_stock_count: 0 },
];

export const mockInventoryAlerts: InventoryAlert[] = [
  { id: 'alert-1', type: 'fuel_low', severity: 'warning', title: 'Niski poziom benzyny', description: 'Zbiornik benzyna: 17% (85 l / 500 l)', item_id: 'tank-3' },
  { id: 'alert-2', type: 'expiring', severity: 'warning', title: 'Roundup PowerFlex — wygasa', description: 'Termin waznosci: 30.06.2026 (8 miesiecy)', item_id: 'inv-7' },
  { id: 'alert-3', type: 'low_stock', severity: 'critical', title: 'Pasek klinowy Fendt 724 — ostatnia sztuka', description: 'Stan: 1 szt (min. 1 szt)', item_id: 'inv-13' },
  { id: 'alert-4', type: 'low_stock', severity: 'warning', title: 'Filtr powietrza JD — niski stan', description: 'Stan: 2 szt (min. 1 szt)', item_id: 'inv-12' },
];
