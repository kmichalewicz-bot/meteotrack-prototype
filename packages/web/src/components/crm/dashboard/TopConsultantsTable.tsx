'use client';

interface ConsultantData {
  ownerId: string;
  ownerName: string;
  acceptedQuotes: number;
  totalRevenue: number;
}

interface TopConsultantsTableProps {
  data: ConsultantData[];
}

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function TopConsultantsTable({ data }: TopConsultantsTableProps) {
  const sorted = [...data].sort((a, b) => b.totalRevenue - a.totalRevenue);

  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
      <h3 className="font-display text-base font-semibold text-soil-900 mb-4">Top konsultanci</h3>
      {sorted.length === 0 ? (
        <p className="text-sm text-soil-500 font-body">Brak danych</p>
      ) : (
        <table className="w-full text-sm font-body">
          <thead>
            <tr className="text-left text-xs text-soil-500 uppercase tracking-wider border-b border-soil-200">
              <th className="pb-2 pr-4">#</th>
              <th className="pb-2 pr-4">Konsultant</th>
              <th className="pb-2 pr-4 text-right">Akceptowane</th>
              <th className="pb-2 text-right">Przychod</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soil-100">
            {sorted.map((c, idx) => (
              <tr key={c.ownerId}>
                <td className="py-2 pr-4 text-soil-400 font-mono">{idx + 1}</td>
                <td className="py-2 pr-4 text-soil-800 font-medium">{c.ownerName}</td>
                <td className="py-2 pr-4 text-right font-mono text-soil-700">{c.acceptedQuotes}</td>
                <td className="py-2 text-right font-mono text-field-700 font-medium">{fmtPLN(c.totalRevenue)} PLN</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
