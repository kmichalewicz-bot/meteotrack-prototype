'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { FuelTank, ConfigRevision } from '@/lib/mock-data/types';

const fuelTypeLabels: Record<string, string> = {
  diesel: 'Diesel (ON)',
  adblue: 'AdBlue (DEF)',
  gasoline: 'Benzyna',
  lpg: 'LPG',
};

const changeTypeLabels: Record<string, string> = {
  create: 'Utworzenie',
  update: 'Edycja',
  archive: 'Archiwizacja',
  restore: 'Przywrocenie',
  rollback: 'Cofniecie',
};

function getLevelColor(pct: number, threshold: number): string {
  if (pct <= threshold) return 'bg-red-500';
  if (pct <= threshold + 15) return 'bg-harvest-500';
  return 'bg-field-600';
}

function getStatusBadge(pct: number, threshold: number): { label: string; variant: 'success' | 'warning' | 'error' } {
  if (pct <= threshold) return { label: 'Niski!', variant: 'error' };
  if (pct <= threshold + 15) return { label: 'Uwaga', variant: 'warning' };
  return { label: 'OK', variant: 'success' };
}

function toDate(v: unknown): Date {
  if (v instanceof Date) return v;
  if (typeof v === 'string') return new Date(v);
  if (v && typeof v === 'object') {
    const s = (v as Record<string, unknown>)._seconds ?? (v as Record<string, unknown>).seconds;
    if (typeof s === 'number') return new Date(s * 1000);
  }
  return new Date(NaN);
}

function formatDate(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
}

function formatDateTime(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

interface FuelTankCardProps {
  tank: FuelTank;
  onUpdate: (data: {
    tank_id: string;
    name?: string;
    fuel_type?: string;
    capacity_liters?: number;
    low_level_threshold_pct?: number;
    cost_per_liter?: number;
    change_summary?: string;
  }) => Promise<{ success: boolean }>;
  onArchive: (data: { tank_id: string; reason?: string }) => Promise<{ success: boolean }>;
  onRestore: (data: { tank_id: string; target_version?: number }) => Promise<{ success: boolean }>;
  revisions: ConfigRevision[];
  revisionsLoading: boolean;
  onLoadHistory: () => void;
  updating: boolean;
  archiving: boolean;
  restoring: boolean;
}

export function FuelTankCard({
  tank,
  onUpdate,
  onArchive,
  onRestore,
  revisions,
  revisionsLoading,
  onLoadHistory,
  updating,
  archiving,
  restoring,
}: FuelTankCardProps) {
  const [mode, setMode] = useState<'view' | 'edit' | 'archive-confirm' | 'history'>('view');

  // Edit form state
  const [editName, setEditName] = useState(tank.name);
  const [editFuelType, setEditFuelType] = useState<'diesel' | 'adblue' | 'gasoline' | 'lpg'>(tank.fuel_type);
  const [editCapacity, setEditCapacity] = useState(String(tank.capacity_liters));
  const [editThreshold, setEditThreshold] = useState(String(tank.low_level_threshold_pct));
  const [editCost, setEditCost] = useState(String(tank.cost_per_liter));
  const [editReason, setEditReason] = useState('');

  // Archive form state
  const [archiveReason, setArchiveReason] = useState('');

  const color = getLevelColor(tank.current_level_pct, tank.low_level_threshold_pct);
  const status = getStatusBadge(tank.current_level_pct, tank.low_level_threshold_pct);

  function openEdit() {
    setEditName(tank.name);
    setEditFuelType(tank.fuel_type);
    setEditCapacity(String(tank.capacity_liters));
    setEditThreshold(String(tank.low_level_threshold_pct));
    setEditCost(String(tank.cost_per_liter));
    setEditReason('');
    setMode('edit');
  }

  async function handleSaveEdit() {
    const result = await onUpdate({
      tank_id: tank.id,
      name: editName !== tank.name ? editName : undefined,
      fuel_type: editFuelType !== tank.fuel_type ? editFuelType : undefined,
      capacity_liters: Number(editCapacity) !== tank.capacity_liters ? Number(editCapacity) : undefined,
      low_level_threshold_pct: Number(editThreshold) !== tank.low_level_threshold_pct ? Number(editThreshold) : undefined,
      cost_per_liter: Number(editCost) !== tank.cost_per_liter ? Number(editCost) : undefined,
      change_summary: editReason || undefined,
    });
    if (result.success) setMode('view');
  }

  async function handleArchive() {
    const result = await onArchive({ tank_id: tank.id, reason: archiveReason || undefined });
    if (result.success) setMode('view');
  }

  function openHistory() {
    setMode('history');
    onLoadHistory();
  }

  // ---- EDIT MODE ----
  if (mode === 'edit') {
    return (
      <Card className="animate-fade-in-up border-2 border-field-200">
        <h4 className="font-display text-sm font-bold text-soil-900 mb-3">Edytuj zbiornik</h4>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Nazwa</label>
            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Typ paliwa</label>
              <select value={editFuelType} onChange={(e) => setEditFuelType(e.target.value as 'diesel' | 'adblue' | 'gasoline' | 'lpg')}
                className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none">
                <option value="diesel">Diesel (ON)</option>
                <option value="adblue">AdBlue</option>
                <option value="gasoline">Benzyna</option>
                <option value="lpg">LPG</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Pojemnosc (l)</label>
              <input type="number" value={editCapacity} onChange={(e) => setEditCapacity(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Prog alarmu (%)</label>
              <input type="number" value={editThreshold} onChange={(e) => setEditThreshold(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none" />
            </div>
            <div>
              <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Cena/l (PLN)</label>
              <input type="number" step="0.01" value={editCost} onChange={(e) => setEditCost(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Powod zmiany (opcjonalne)</label>
            <input type="text" value={editReason} onChange={(e) => setEditReason(e.target.value)}
              placeholder="np. Korekta ceny paliwa"
              className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={() => setMode('view')} className="px-3 py-1.5 text-xs font-body font-medium text-soil-600 hover:text-soil-800">Anuluj</button>
          <button onClick={handleSaveEdit} disabled={updating || !editName || !editCapacity}
            className="px-3 py-1.5 bg-field-700 text-white rounded-lg text-xs font-body font-medium hover:bg-field-800 disabled:opacity-50">
            {updating ? 'Zapisywanie...' : 'Zapisz'}
          </button>
        </div>
      </Card>
    );
  }

  // ---- ARCHIVE CONFIRM MODE ----
  if (mode === 'archive-confirm') {
    return (
      <Card className="animate-fade-in-up border-2 border-red-200">
        <h4 className="font-display text-sm font-bold text-red-700 mb-2">Archiwizuj zbiornik</h4>
        <p className="text-xs font-body text-soil-600 mb-3">
          Zbiornik &quot;{tank.name}&quot; zostanie zarchiwizowany. Nie bedzie widoczny na liscie, ale dane i historia zostana zachowane.
        </p>
        <div className="mb-3">
          <label className="text-xs font-medium text-soil-600 font-body mb-1 block">Powod (opcjonalne)</label>
          <input type="text" value={archiveReason} onChange={(e) => setArchiveReason(e.target.value)}
            placeholder="np. Zbiornik wycofany z uzytku"
            className="w-full px-2.5 py-2 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-red-300 focus:border-red-400 outline-none" />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={() => setMode('view')} className="px-3 py-1.5 text-xs font-body font-medium text-soil-600 hover:text-soil-800">Anuluj</button>
          <button onClick={handleArchive} disabled={archiving}
            className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-body font-medium hover:bg-red-700 disabled:opacity-50">
            {archiving ? 'Archiwizowanie...' : 'Potwierdz archiwizacje'}
          </button>
        </div>
      </Card>
    );
  }

  // ---- HISTORY MODE ----
  if (mode === 'history') {
    return (
      <Card className="animate-fade-in-up border-2 border-soil-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-display text-sm font-bold text-soil-900">Historia zmian: {tank.name}</h4>
          <button onClick={() => setMode('view')} className="text-xs font-body font-medium text-soil-500 hover:text-soil-700">Zamknij</button>
        </div>
        {revisionsLoading ? (
          <p className="text-xs font-body text-soil-400">Ladowanie historii...</p>
        ) : revisions.length === 0 ? (
          <p className="text-xs font-body text-soil-400">Brak historii zmian</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {revisions.map((rev) => (
              <div key={rev.id} className="flex items-start justify-between border-b border-soil-50 pb-2 last:border-0">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Badge variant={rev.change_type === 'archive' ? 'error' : rev.change_type === 'create' ? 'success' : 'warning'} size="sm">
                      {changeTypeLabels[rev.change_type] ?? rev.change_type}
                    </Badge>
                    <span className="text-xs font-mono text-soil-400">v{rev.version}</span>
                  </div>
                  <p className="text-xs font-body text-soil-700">{rev.change_summary}</p>
                  <p className="text-xs font-body text-soil-400 mt-0.5">
                    {rev.created_at ? formatDateTime(rev.created_at) : ''} &middot; {rev.created_by}
                  </p>
                </div>
                {rev.change_type !== 'create' && (
                  <button
                    onClick={async () => {
                      const result = await onRestore({ tank_id: tank.id, target_version: rev.version });
                      if (result.success) onLoadHistory();
                    }}
                    disabled={restoring}
                    className="ml-2 px-2 py-1 text-xs font-body font-medium text-field-700 hover:bg-field-50 rounded transition-colors disabled:opacity-50"
                  >
                    Przywroc
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }

  // ---- VIEW MODE (default) ----
  return (
    <Card className="animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="font-display text-sm font-semibold text-soil-900">{tank.name}</h4>
          <p className="font-body text-xs text-soil-400">{fuelTypeLabels[tank.fuel_type]}</p>
        </div>
        <div className="flex items-center gap-1">
          <Badge variant={status.variant} size="sm">{status.label}</Badge>
        </div>
      </div>

      {/* Visual tank level */}
      <div className="relative w-full h-24 rounded-xl bg-soil-50 border border-soil-100 overflow-hidden mb-3">
        <div
          className={`absolute bottom-0 left-0 right-0 ${color} transition-all duration-700 rounded-b-xl`}
          style={{ height: `${tank.current_level_pct}%`, opacity: 0.3 }}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-bold text-soil-900 tabular-nums">{tank.current_level_pct ?? 0}%</span>
          <span className="font-body text-xs text-soil-500">{(tank.current_level_liters ?? 0).toLocaleString('pl-PL')} / {(tank.capacity_liters ?? 0).toLocaleString('pl-PL')} l</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-body text-soil-400 mb-3">
        <span>Cena: {(tank.cost_per_liter ?? 0).toFixed(2)} zl/l</span>
        <span>Odczyt: {formatDate(tank.last_reading_date)}</span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 border-t border-soil-100 pt-2.5">
        <button onClick={openEdit}
          className="px-2.5 py-1 text-xs font-body font-medium text-field-700 hover:bg-field-50 rounded transition-colors">
          Edytuj
        </button>
        <button onClick={() => { setArchiveReason(''); setMode('archive-confirm'); }}
          className="px-2.5 py-1 text-xs font-body font-medium text-red-600 hover:bg-red-50 rounded transition-colors">
          Archiwizuj
        </button>
        <button onClick={openHistory}
          className="px-2.5 py-1 text-xs font-body font-medium text-soil-500 hover:bg-soil-50 rounded transition-colors ml-auto">
          Historia zmian
        </button>
      </div>
    </Card>
  );
}
