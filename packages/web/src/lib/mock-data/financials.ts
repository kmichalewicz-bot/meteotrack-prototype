import type { FinancialSummary } from './types';

export const mockFinancials: FinancialSummary = {
  season: '2025/2026', total_cost_pln: 198400, total_revenue_pln: 486000,
  savings_from_optimization_pln: 68400, savings_per_ha: 380, trend_vs_last_season_pct: 12,
  fields: [
    { field_id: 'f1', field_name: 'Pole Zachodnie', cost_pln: 47166, revenue_pln: 134400, roi_pct: 185 },
    { field_id: 'f2', field_name: 'Pole za Lasem', cost_pln: 16450, revenue_pln: 119000, roi_pct: 623 },
    { field_id: 'f3', field_name: 'Pole Dolne', cost_pln: 30968, revenue_pln: 72800, roi_pct: 135 },
    { field_id: 'f4', field_name: 'Pole przy Drodze', cost_pln: 62700, revenue_pln: 114000, roi_pct: 82 },
    { field_id: 'f5', field_name: 'Pole Polnocne', cost_pln: 26400, revenue_pln: 35200, roi_pct: 33 },
    { field_id: 'f6', field_name: 'Laki', cost_pln: 14716, revenue_pln: 10600, roi_pct: -28 },
  ],
};
