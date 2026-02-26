'use client';

interface NutrientCalcData {
  uptake: number; uptakeCorrected: number; naturalLosses: number; totalDemand: number;
  naturalInflow: number; fertilizerInflow: number; totalInflow: number;
  boundaryNumber: number; delta: number; soilCorrectionPercent: number;
  doseBeforeCorrection: number; doseFinal: number;
}

interface Props {
  sampleId: string;
  P2O5: NutrientCalcData;
  K2O: NutrientCalcData;
  MgO: NutrientCalcData;
}

const ROWS: Array<{ key: keyof NutrientCalcData; label: string }> = [
  { key: 'uptake', label: 'Pobranie bazowe' },
  { key: 'uptakeCorrected', label: 'Pobranie skorygowane' },
  { key: 'naturalLosses', label: 'Straty naturalne' },
  { key: 'totalDemand', label: 'Zapotrzebowanie' },
  { key: 'naturalInflow', label: 'Dopływ naturalny' },
  { key: 'fertilizerInflow', label: 'Dopływ z nawozów' },
  { key: 'totalInflow', label: 'Dopływ łączny' },
  { key: 'boundaryNumber', label: 'Liczba graniczna' },
  { key: 'delta', label: 'Delta (próbka − LG)' },
  { key: 'soilCorrectionPercent', label: 'Korekta glebowa [%]' },
  { key: 'doseBeforeCorrection', label: 'Dawka przed korektą' },
  { key: 'doseFinal', label: 'Dawka końcowa' },
];

function formatValue(v: number, key: string): string {
  if (key === 'soilCorrectionPercent') return `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
  return v.toFixed(1);
}

export function NutrientBreakdownTable({ sampleId, P2O5, K2O, MgO }: Props) {
  return (
    <div className="rounded-xl border border-soil-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-soil-100">
        <h3 className="text-sm font-semibold text-soil-900">Próbka {sampleId} — rozbicie obliczeń</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-soil-50 text-soil-600">
              <th className="px-4 py-2 text-left font-medium">Krok</th>
              <th className="px-4 py-2 text-right font-medium text-orange-700">P₂O₅</th>
              <th className="px-4 py-2 text-right font-medium text-purple-700">K₂O</th>
              <th className="px-4 py-2 text-right font-medium text-teal-700">MgO</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const isFinal = row.key === 'doseFinal';
              return (
                <tr key={row.key} className={`border-t border-soil-50 ${isFinal ? 'bg-field-50 font-bold' : ''}`}>
                  <td className="px-4 py-2 text-soil-800">{row.label}</td>
                  <td className="px-4 py-2 text-right">{formatValue(P2O5[row.key], row.key)}</td>
                  <td className="px-4 py-2 text-right">{formatValue(K2O[row.key], row.key)}</td>
                  <td className="px-4 py-2 text-right">{formatValue(MgO[row.key], row.key)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
