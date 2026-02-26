'use client';

import { useState } from 'react';
import type { FarmRole } from '@meteotrack/shared';

const ROLE_DESCRIPTIONS: Record<string, string> = {
  worker: 'Może rejestrować zabiegi i zarządzać magazynem.',
  manager: 'Może zapraszać nowych członków i zarządzać polami.',
  viewer: 'Może wyświetlać dane, ale nie może ich zmieniać.',
};

interface InviteMemberModalProps {
  onClose: () => void;
  onInvite: (email: string, role: FarmRole) => Promise<void>;
}

export function InviteMemberModal({ onClose, onInvite }: InviteMemberModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<FarmRole>('worker');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setIsLoading(true);
    try {
      await onInvite(email.trim(), role);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się wysłać zaproszenia.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-card shadow-card w-full max-w-sm p-6 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg text-soil-900 mb-1">
          Zaproś do zespołu
        </h3>
        <p className="text-soil-500 text-sm font-body mb-5">
          Wyślij zaproszenie na adres email.
        </p>

        <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">
          Adres email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jan@example.pl"
          className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
          autoFocus
        />

        <label className="block text-sm font-medium text-soil-600 mb-1.5 mt-4 font-body">
          Rola
        </label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as FarmRole)}
          className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
        >
          <option value="worker">Pracownik</option>
          <option value="manager">Zarządca</option>
          <option value="viewer">Obserwator</option>
        </select>
        <p className="text-soil-400 text-xs mt-1 font-body">
          {ROLE_DESCRIPTIONS[role]}
        </p>

        {error && (
          <p className="text-red-600 text-sm font-body mt-3">{error}</p>
        )}

        <div className="flex gap-2 mt-5">
          <button
            onClick={onClose}
            className="flex-1 min-h-[48px] border border-soil-300 text-soil-600 font-medium rounded-button transition-colors hover:bg-soil-50 font-body"
          >
            Anuluj
          </button>
          <button
            onClick={handleSubmit}
            disabled={!email.trim() || isLoading}
            className="flex-1 min-h-[48px] bg-field-700 hover:bg-field-800 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body"
          >
            {isLoading ? 'Wysyłanie...' : 'Wyślij zaproszenie'}
          </button>
        </div>
      </div>
    </div>
  );
}
