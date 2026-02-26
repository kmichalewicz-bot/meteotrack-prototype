'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { SeasonPlanStatus } from '@/lib/mock-data/types';

const STEPS: { status: SeasonPlanStatus; label: string }[] = [
  { status: 'draft', label: 'Szkic' },
  { status: 'review', label: 'W akceptacji' },
  { status: 'approved', label: 'Zatwierdzony' },
  { status: 'active', label: 'Aktywny' },
  { status: 'completed', label: 'Zakonczony' },
];

const statusIndex = (s: SeasonPlanStatus) => STEPS.findIndex((st) => st.status === s);

const badgeVariant: Record<SeasonPlanStatus, 'neutral' | 'warning' | 'success' | 'info' | 'neutral'> = {
  draft: 'neutral',
  review: 'warning',
  approved: 'success',
  active: 'info',
  completed: 'neutral',
};

const statusColor: Record<SeasonPlanStatus, string> = {
  draft: 'bg-soil-400',
  review: 'bg-harvest-500',
  approved: 'bg-field-700',
  active: 'bg-blue-600',
  completed: 'bg-soil-500',
};

interface SowingPlanStatusBarProps {
  season: string;
  status: SeasonPlanStatus;
  onStatusChange: (status: SeasonPlanStatus) => void;
  onRevertToDraft?: (reason: string) => void;
  hasAnyEntries: boolean;
  hasAnySown: boolean;
}

export function SowingPlanStatusBar({
  season,
  status,
  onStatusChange,
  onRevertToDraft,
  hasAnyEntries,
  hasAnySown,
}: SowingPlanStatusBarProps) {
  const currentIdx = statusIndex(status);
  const [showRevertDialog, setShowRevertDialog] = useState(false);
  const [revertReason, setRevertReason] = useState('');

  const actions = getActions(status, hasAnyEntries, hasAnySown);

  const handleActionClick = (target: SeasonPlanStatus) => {
    if (target === 'draft' && (status === 'approved' || status === 'active' || status === 'review')) {
      setShowRevertDialog(true);
      return;
    }
    onStatusChange(target);
  };

  const handleRevertConfirm = () => {
    if (!revertReason.trim()) return;
    onRevertToDraft?.(revertReason.trim());
    setShowRevertDialog(false);
    setRevertReason('');
  };

  const handleRevertCancel = () => {
    setShowRevertDialog(false);
    setRevertReason('');
  };

  return (
    <>
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Status badge + label */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm font-body text-soil-500">Plan {season}:</span>
            <Badge variant={badgeVariant[status]} size="md">
              {STEPS[currentIdx].label}
            </Badge>
          </div>

          {/* Progress steps */}
          <div className="flex items-center gap-1 flex-1 min-w-0">
            {STEPS.map((step, i) => {
              const isActive = i === currentIdx;
              const isDone = i < currentIdx;
              return (
                <div key={step.status} className="flex items-center gap-1 flex-1">
                  <div className="flex items-center gap-1.5 flex-1">
                    <div
                      className={`w-2.5 h-2.5 rounded-full shrink-0 transition-colors ${
                        isActive ? statusColor[step.status] : isDone ? 'bg-field-400' : 'bg-soil-200'
                      }`}
                    />
                    <span
                      className={`text-xs font-body truncate hidden lg:inline ${
                        isActive ? 'text-soil-900 font-semibold' : isDone ? 'text-soil-500' : 'text-soil-300'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`h-px flex-1 min-w-2 ${isDone ? 'bg-field-400' : 'bg-soil-200'}`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => handleActionClick(action.target)}
                disabled={action.disabled}
                className={`px-4 py-1.5 text-sm font-body font-medium rounded-button transition-colors ${action.className} disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Revert to Draft confirmation dialog */}
      {showRevertDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6 animate-fade-in-up">
            <h3 className="font-display text-lg text-soil-900 mb-2">Cofnij plan do szkicu</h3>
            <p className="text-sm font-body text-soil-500 mb-4">
              Plan zostanie cofniety do statusu &quot;Szkic&quot;. Podaj powod cofniecia:
            </p>
            <textarea
              value={revertReason}
              onChange={(e) => setRevertReason(e.target.value)}
              placeholder="Powod cofniecia planu..."
              rows={3}
              className="w-full px-3 py-2 border border-soil-200 rounded-input text-sm font-body text-soil-900 focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={handleRevertCancel}
                className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleRevertConfirm}
                disabled={!revertReason.trim()}
                className="px-4 py-2 text-sm font-body font-medium bg-harvest-600 text-white rounded-button hover:bg-harvest-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cofnij do szkicu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface ActionDef {
  label: string;
  target: SeasonPlanStatus;
  className: string;
  disabled: boolean;
}

function getActions(status: SeasonPlanStatus, hasEntries: boolean, hasSown: boolean): ActionDef[] {
  switch (status) {
    case 'draft':
      return [
        {
          label: 'Wyslij do akceptacji',
          target: 'review',
          className: 'bg-harvest-100 text-harvest-700 hover:bg-harvest-200 border border-harvest-200',
          disabled: !hasEntries,
        },
      ];
    case 'review':
      return [
        {
          label: 'Cofnij do szkicu',
          target: 'draft',
          className: 'border border-soil-200 text-soil-600 hover:bg-soil-50',
          disabled: false,
        },
        {
          label: 'Zatwierdz',
          target: 'approved',
          className: 'bg-field-700 text-white hover:bg-field-800',
          disabled: false,
        },
      ];
    case 'approved':
      return [
        {
          label: 'Cofnij do szkicu',
          target: 'draft',
          className: 'border border-soil-200 text-soil-600 hover:bg-soil-50',
          disabled: false,
        },
        {
          label: 'Rozpocznij realizacje',
          target: 'active',
          className: 'bg-blue-600 text-white hover:bg-blue-700',
          disabled: false,
        },
      ];
    case 'active':
      return [
        {
          label: 'Cofnij do szkicu',
          target: 'draft',
          className: 'border border-soil-200 text-soil-600 hover:bg-soil-50',
          disabled: false,
        },
        {
          label: 'Zamknij sezon',
          target: 'completed',
          className: 'border border-soil-300 text-soil-700 hover:bg-soil-100',
          disabled: false,
        },
      ];
    case 'completed':
      return [
        {
          label: 'Wznow realizacje',
          target: 'active',
          className: 'border border-soil-200 text-soil-600 hover:bg-soil-50',
          disabled: false,
        },
      ];
    default:
      return [];
  }
}
