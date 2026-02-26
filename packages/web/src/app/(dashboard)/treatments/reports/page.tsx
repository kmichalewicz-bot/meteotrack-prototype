'use client';

import { TreatmentsNav } from '@/components/treatments/treatments-nav';

export default function TreatmentReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Raporty SOR</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Ewidencja zabiegow srodkami ochrony roslin</p>
      </div>

      <TreatmentsNav />

      <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-soil-100 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="2" width="16" height="20" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 7H16M8 11H16M8 15H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-2">Raporty i ewidencja SOR</h2>
        <p className="text-sm font-body text-soil-500 max-w-md mx-auto">
          Generowanie raportow ewidencji zabiegow SOR zgodnych z wymaganiami PIORiN. Funkcjonalnosc dostepna wkrotce.
        </p>
      </div>
    </div>
  );
}
