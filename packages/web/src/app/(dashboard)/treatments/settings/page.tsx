'use client';

import { TreatmentsNav } from '@/components/treatments/treatments-nav';
import { useTreatmentTypes } from '@/lib/use-treatments-api';

const categoryLabels: Record<string, string> = {
  CROP_PROTECTION: 'Ochrona roslin',
  FERTILIZATION: 'Nawozenie',
  TILLAGE: 'Uprawa gleby',
  SOWING: 'Siew',
  HARVEST: 'Zbiory',
  OTHER: 'Inne',
};

export default function TreatmentSettingsPage() {
  const { data: types, loading } = useTreatmentTypes();

  const grouped = types.reduce<Record<string, typeof types>>((acc, t) => {
    if (!acc[t.category]) acc[t.category] = [];
    acc[t.category].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Ustawienia zabiegow</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Zarzadzaj typami zabiegow i szablonami</p>
      </div>

      <TreatmentsNav />

      {loading ? (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-500 font-body animate-pulse">Ladowanie...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Treatment types list */}
          <div className="bg-white rounded-xl border border-soil-200">
            <div className="px-5 py-4 border-b border-soil-100 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-soil-900">Typy zabiegow</h2>
              <button className="inline-flex items-center gap-2 px-3 py-1.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 3V11M3 7H11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                Dodaj typ zabiegu
              </button>
            </div>
            <div className="divide-y divide-soil-50">
              {Object.entries(grouped).map(([category, categoryTypes]) => (
                <div key={category} className="px-5 py-4">
                  <h3 className="text-xs font-semibold text-soil-400 uppercase tracking-wider mb-3 font-body">
                    {categoryLabels[category] ?? category}
                  </h3>
                  <div className="space-y-2">
                    {categoryTypes.map((tt) => (
                      <div key={tt.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-soil-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                            style={{ backgroundColor: tt.color }}
                          >
                            {tt.name.charAt(0)}
                          </div>
                          <div>
                            <span className="text-sm font-body font-medium text-soil-800">{tt.name}</span>
                            <div className="flex items-center gap-2 mt-0.5">
                              {tt.requires_sor_compliance && (
                                <span className="text-[10px] font-body text-red-600 bg-red-50 px-1.5 py-0.5 rounded">SOR</span>
                              )}
                              {tt.is_custom && (
                                <span className="text-[10px] font-body text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Wlasny</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${tt.is_active ? 'bg-field-500' : 'bg-soil-300'}`} />
                          <button className="text-xs font-body text-soil-500 hover:text-soil-700 transition-colors">
                            Edytuj
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
