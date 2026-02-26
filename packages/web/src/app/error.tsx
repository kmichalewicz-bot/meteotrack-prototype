'use client';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-soil-50 flex items-center justify-center px-4">
      <div className="text-center animate-fade-in-up">
        <h2 className="font-display text-2xl text-soil-900 mb-2">Cos poszlo nie tak</h2>
        <p className="text-soil-500 font-body mb-6">{error.message || 'Wystapil nieoczekiwany blad'}</p>
        <button onClick={reset} className="px-6 py-2.5 bg-field-700 hover:bg-field-800 text-white rounded-button font-body font-medium transition-colors">
          Sprobuj ponownie
        </button>
      </div>
    </div>
  );
}
