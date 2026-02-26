'use client';

const defaultStages = [
  { name: 'Lead', probability: 10, rotting: 14, color: '#94A3B8', type: 'Otwarty' },
  { name: 'Kontakt nawiązany', probability: 20, rotting: 10, color: '#60A5FA', type: 'Otwarty' },
  { name: 'Analiza potrzeb', probability: 40, rotting: 14, color: '#A78BFA', type: 'Otwarty' },
  { name: 'Oferta wysłana', probability: 60, rotting: 7, color: '#FBBF24', type: 'Otwarty' },
  { name: 'Negocjacje', probability: 80, rotting: 7, color: '#F97316', type: 'Otwarty' },
  { name: 'Wygrana', probability: 100, rotting: 0, color: '#22C55E', type: 'Zamknięty (wygrana)' },
  { name: 'Przegrana', probability: 0, rotting: 0, color: '#EF4444', type: 'Zamknięty (przegrana)' },
  { name: 'Sezonowe wstrzymanie', probability: 0, rotting: 0, color: '#CBD5E1', type: 'Zamrożony' },
];

export default function CrmSettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Ustawienia CRM</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Konfiguracja pipeline&apos;u i etapów sprzedaży.</p>
      </div>

      {/* Pipeline Name */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Pipeline</h2>
        <div className="max-w-md">
          <label className="block text-xs text-soil-500 font-body uppercase tracking-wider mb-1">
            Nazwa pipeline
          </label>
          <input
            type="text"
            defaultValue="Domyślny pipeline"
            className="w-full px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Stages Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-soil-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-soil-800">Etapy sprzedaży</h2>
          <button className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            + Dodaj etap
          </button>
        </div>
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Nazwa</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Prawdopodobieństwo (%)</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Rotting (dni)</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Kolor</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Typ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soil-100">
            {defaultStages.map((stage) => (
              <tr key={stage.name} className="hover:bg-soil-50 transition-colors">
                <td className="px-4 py-3 text-sm text-soil-700 font-body">{stage.name}</td>
                <td className="px-4 py-3 text-sm text-soil-700 font-body">{stage.probability}%</td>
                <td className="px-4 py-3 text-sm text-soil-700 font-body">{stage.rotting}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded border border-soil-200"
                      style={{ backgroundColor: stage.color }}
                    />
                    <span className="text-xs text-soil-500 font-body font-mono">{stage.color}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-soil-700 font-body">{stage.type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <button className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors">
          Zapisz zmiany
        </button>
      </div>
    </div>
  );
}
