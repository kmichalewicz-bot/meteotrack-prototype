'use client';

import { TreatmentsNav } from '@/components/treatments/treatments-nav';

export default function TreatmentMapPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Mapa zabiegow</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Wizualizacja zabiegow na mapie pol</p>
      </div>

      <TreatmentsNav />

      <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-soil-100 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M3 7V19L9 16L15 19L21 16V4L15 7L9 4L3 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M9 4V16M15 7V19" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-2">Mapa zabiegow</h2>
        <p className="text-sm font-body text-soil-500 max-w-md mx-auto">
          Interaktywna mapa z historia zabiegow per pole. Funkcjonalnosc dostepna wkrotce.
        </p>
      </div>
    </div>
  );
}
