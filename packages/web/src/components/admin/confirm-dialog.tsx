'use client';

import { useCallback } from 'react';

// ---------------------------------------------------------------------------
// Confirmation dialog for admin actions
// ---------------------------------------------------------------------------

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Potwierdz',
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget && !loading) onCancel();
    },
    [onCancel, loading],
  );

  if (!open) return null;

  const confirmBtnClass =
    confirmVariant === 'danger'
      ? 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300'
      : 'bg-field-600 text-white hover:bg-field-700 disabled:bg-field-300';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
        <h3 className="font-display text-lg font-semibold text-soil-900">
          {title}
        </h3>
        <p className="font-body text-sm text-soil-600 mt-2">{message}</p>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-soil-200 text-sm font-medium text-soil-700 hover:bg-soil-50 disabled:opacity-50"
          >
            Anuluj
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${confirmBtnClass}`}
          >
            {loading ? 'Przetwarzanie...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
