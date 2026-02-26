'use client';

import { TreatmentsNav } from '@/components/treatments/treatments-nav';

export default function TreatmentCalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Kalendarz zabiegow</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Widok kalendarza wszystkich zabiegow w sezonie</p>
      </div>

      <TreatmentsNav />

      <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-soil-100 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3 10H21" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 2V6M16 2V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-2">Kalendarz zabiegow</h2>
        <p className="text-sm font-body text-soil-500 max-w-md mx-auto">
          Widok kalendarza z planowanymi i wykonanymi zabiegami. Funkcjonalnosc dostepna wkrotce.
        </p>
      </div>
    </div>
  );
}
