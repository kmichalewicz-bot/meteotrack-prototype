'use client';

import { TreatmentsNav } from '@/components/treatments/treatments-nav';
import { useTreatmentTypes } from '@/lib/use-treatments-api';
import Link from 'next/link';

const categoryLabels: Record<string, string> = {
  CROP_PROTECTION: 'Ochrona roslin',
  FERTILIZATION: 'Nawozenie',
  TILLAGE: 'Uprawa gleby',
  SOWING: 'Siew',
  HARVEST: 'Zbiory',
  OTHER: 'Inne',
};

export default function NewTreatmentPage() {
  const { data: types, loading } = useTreatmentTypes();

  // Group types by category
  const grouped = types.reduce<Record<string, typeof types>>((acc, t) => {
    if (!acc[t.category]) acc[t.category] = [];
    acc[t.category].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Nowy zabieg</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Wybierz typ zabiegu i uzupelnij dane</p>
      </div>

      <TreatmentsNav />

      {loading ? (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-500 font-body animate-pulse">Ladowanie typow zabiegow...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Treatment type selector grid */}
          {Object.entries(grouped).map(([category, categoryTypes]) => (
            <div key={category}>
              <h2 className="font-display text-sm font-semibold text-soil-500 uppercase tracking-wider mb-3">
                {categoryLabels[category] ?? category}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {categoryTypes.map((tt) => (
                  <button
                    key={tt.id}
                    className="flex flex-col items-center gap-2 p-4 bg-white border border-soil-200 rounded-xl hover:border-field-400 hover:shadow-sm transition-all text-center"
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg"
                      style={{ backgroundColor: tt.color }}
                    >
                      {tt.icon.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-body font-medium text-soil-800">{tt.name}</span>
                    {tt.requires_sor_compliance && (
                      <span className="text-[10px] font-body text-red-600 bg-red-50 px-1.5 py-0.5 rounded">SOR</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Form fields */}
          <div className="bg-white rounded-xl border border-soil-200 p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-soil-900">Szczegoly zabiegu</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-body font-medium text-soil-700 mb-1.5">Pole</label>
                <select className="w-full px-3 py-2.5 rounded-lg border border-soil-200 text-sm font-body text-soil-800 focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none">
                  <option value="">Wybierz pole...</option>
                  <option value="field-1">Za lasem (12.5 ha)</option>
                  <option value="field-2">Dolne (15.0 ha)</option>
                  <option value="field-3">Przy drodze (8.3 ha)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-body font-medium text-soil-700 mb-1.5">Data zabiegu</label>
                <input
                  type="date"
                  className="w-full px-3 py-2.5 rounded-lg border border-soil-200 text-sm font-body text-soil-800 focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-body font-medium text-soil-700 mb-1.5">Notatki</label>
              <textarea
                rows={3}
                className="w-full px-3 py-2.5 rounded-lg border border-soil-200 text-sm font-body text-soil-800 focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none resize-none"
                placeholder="Opcjonalne notatki..."
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors">
                Zapisz zabieg
              </button>
              <Link
                href="/treatments"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-soil-200 rounded-lg text-sm font-body font-medium text-soil-700 hover:bg-soil-50 transition-colors"
              >
                Anuluj
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
