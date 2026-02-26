'use client';

export default function OpsQueuePage() {
  return (
    <div className="max-w-4xl">
      <h2 className="text-2xl font-display text-soil-900 mb-2">Kolejka zamowien</h2>
      <p className="text-soil-500 font-body mb-6">Przegladaj i zarzadzaj biezacymi zamowieniami klientow.</p>
      <div className="bg-white rounded-xl border border-soil-200 p-8 text-center">
        <div className="text-4xl mb-3">📋</div>
        <p className="text-soil-600 font-body">Modul w budowie</p>
        <p className="text-sm text-soil-400 font-body mt-1">Lista zamowien, statusy realizacji, priorytety</p>
      </div>
    </div>
  );
}
