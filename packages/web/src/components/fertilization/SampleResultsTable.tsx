'use client';

interface SampleCalc {
  sampleId: string;
  P2O5: { doseFinal: number };
  K2O: { doseFinal: number };
  MgO: { doseFinal: number };
  limingDose: number | null;
}

export function SampleResultsTable({ calculations }: { calculations: SampleCalc[] }) {
  return (
    <div className="rounded-xl border border-soil-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-soil-100">
        <h3 className="text-sm font-semibold text-soil-900">Wyniki per próbka</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-soil-50 text-soil-600">
              <th className="px-4 py-2 text-left font-medium">Próbka</th>
              <th className="px-4 py-2 text-right font-medium">P₂O₅</th>
              <th className="px-4 py-2 text-right font-medium">K₂O</th>
              <th className="px-4 py-2 text-right font-medium">MgO</th>
              <th className="px-4 py-2 text-right font-medium">CaO</th>
            </tr>
          </thead>
          <tbody>
            {calculations.map((calc) => (
              <tr key={calc.sampleId} className="border-t border-soil-50">
                <td className="px-4 py-2 font-medium text-soil-800">{calc.sampleId}</td>
                <td className="px-4 py-2 text-right text-orange-700 font-semibold">{Math.round(calc.P2O5.doseFinal)}</td>
                <td className="px-4 py-2 text-right text-purple-700 font-semibold">{Math.round(calc.K2O.doseFinal)}</td>
                <td className="px-4 py-2 text-right text-teal-700 font-semibold">{Math.round(calc.MgO.doseFinal)}</td>
                <td className="px-4 py-2 text-right text-amber-700 font-semibold">
                  {calc.limingDose ? `${(calc.limingDose * 1000).toFixed(0)}` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
