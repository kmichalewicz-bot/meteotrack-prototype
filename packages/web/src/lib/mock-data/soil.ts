import type { SoilTestResult } from './types';

export const mockSoilResults: SoilTestResult[] = [
  { field_id: 'f1', field_name: 'Pole Zachodnie', sampled_at: '2025-10-12', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 6.2, ph_class: 'lekko_kwasny', phosphorus_mg: 14.8, p_class: 'srednia', potassium_mg: 18.5, k_class: 'wysoka', magnesium_mg: 7.2, mg_class: 'srednia', cec_cmol: 12.8, organic_matter_pct: 2.1 },
  { field_id: 'f2', field_name: 'Pole za Lasem', sampled_at: '2025-10-12', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 6.8, ph_class: 'obojetny', phosphorus_mg: 22.1, p_class: 'wysoka', potassium_mg: 15.3, k_class: 'srednia', magnesium_mg: 9.8, mg_class: 'wysoka', cec_cmol: 15.2, organic_matter_pct: 2.8 },
  { field_id: 'f3', field_name: 'Pole Dolne', sampled_at: '2025-09-28', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 5.2, ph_class: 'kwasny', phosphorus_mg: 8.4, p_class: 'niska', potassium_mg: 11.2, k_class: 'srednia', magnesium_mg: 4.1, mg_class: 'niska', cec_cmol: 8.5, organic_matter_pct: 1.4 },
  { field_id: 'f4', field_name: 'Pole przy Drodze', sampled_at: '2025-10-15', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 6.5, ph_class: 'lekko_kwasny', phosphorus_mg: 19.3, p_class: 'wysoka', potassium_mg: 24.7, k_class: 'bardzo_wysoka', magnesium_mg: 11.2, mg_class: 'wysoka', cec_cmol: 18.4, organic_matter_pct: 3.2 },
  { field_id: 'f5', field_name: 'Pole Polnocne', sampled_at: '2025-10-15', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 5.8, ph_class: 'lekko_kwasny', phosphorus_mg: 12.1, p_class: 'srednia', potassium_mg: 13.8, k_class: 'srednia', magnesium_mg: 5.9, mg_class: 'srednia', cec_cmol: 10.1, organic_matter_pct: 1.8 },
  { field_id: 'f6', field_name: 'Laki', sampled_at: '2025-09-28', lab_name: 'Laboratorium IUNG Pulawy', ph_kcl: 5.5, ph_class: 'kwasny', phosphorus_mg: 6.2, p_class: 'bardzo_niska', potassium_mg: 9.4, k_class: 'niska', magnesium_mg: 3.8, mg_class: 'niska', cec_cmol: 22.6, organic_matter_pct: 8.4 },
];
