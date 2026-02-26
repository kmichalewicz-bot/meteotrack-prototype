'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { InventoryNav } from '@/components/inventory/inventory-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';
import { FuelTankCard } from '@/components/inventory/fuel-tank-card';
import {
  useFuelData,
  useLogRefueling,
  useCreateFuelTank,
  useUpdateFuelTank,
  useArchiveFuelTank,
  useRestoreFuelTank,
  useFuelTankHistory,
} from '@/lib/use-inventory-api';

const fuelTypeLabels: Record<string, string> = { diesel: 'Diesel (ON)', adblue: 'AdBlue (DEF)', gasoline: 'Benzyna', lpg: 'LPG' };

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

function formatTime(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export default function FuelPage() {
  const [showForm, setShowForm] = useState(false);
  const { data, loading, source, refetch } = useFuelData();
  const { tanks, refuelings } = data;
  const { execute: logRefueling, submitting } = useLogRefueling();

  // Form state
  const [formTankId, setFormTankId] = useState('');
  const [formEquipment, setFormEquipment] = useState('');
  const [formLiters, setFormLiters] = useState('');
  const [formMeter, setFormMeter] = useState('');
  const [formMeterUnit, setFormMeterUnit] = useState<'mth' | 'km'>('mth');

  // Tank creation form state
  const [showTankForm, setShowTankForm] = useState(false);
  const [tankName, setTankName] = useState('');
  const [tankFuelType, setTankFuelType] = useState('diesel');
  const [tankCapacity, setTankCapacity] = useState('');
  const [tankLevel, setTankLevel] = useState('');
  const [tankCost, setTankCost] = useState('');
  const { execute: createTank, submitting: creatingTank } = useCreateFuelTank();

  // Edit/archive/history hooks
  const { execute: updateTank, submitting: updatingTank } = useUpdateFuelTank();
  const { execute: archiveTank, submitting: archivingTank } = useArchiveFuelTank();
  const { execute: restoreTank, submitting: restoringTank } = useRestoreFuelTank();
  const [historyTankId, setHistoryTankId] = useState<string | null>(null);
  const { revisions, loading: revisionsLoading, refetch: refetchHistory } = useFuelTankHistory(historyTankId);

  async function handleCreateTank() {
    if (!tankName || !tankCapacity) return;
    const result = await createTank({
      name: tankName,
      fuel_type: tankFuelType,
      capacity_liters: Number(tankCapacity),
      current_level_liters: tankLevel ? Number(tankLevel) : undefined,
      cost_per_liter: tankCost ? Number(tankCost) : undefined,
    });
    if (result.success) {
      setShowTankForm(false);
      setTankName('');
      setTankCapacity('');
      setTankLevel('');
      setTankCost('');
      refetch();
    }
  }

  const totalFuelValue = tanks.reduce((s, t) => s + (t.current_level_liters ?? 0) * (t.cost_per_liter ?? 0), 0);
  const totalCapacity = tanks.filter((t) => t.fuel_type === 'diesel').reduce((s, t) => s + (t.capacity_liters ?? 0), 0);
  const totalDiesel = tanks.filter((t) => t.fuel_type === 'diesel').reduce((s, t) => s + (t.current_level_liters ?? 0), 0);
  const recentUsage = refuelings.slice(0, 5).reduce((s, r) => s + (r.quantity_liters ?? 0), 0);

  async function handleSubmitRefueling() {
    if (!formTankId || !formLiters) return;
    const result = await logRefueling({
      tank_id: formTankId,
      equipment_name: formEquipment || undefined,
      quantity_liters: Number(formLiters),
      meter_reading: formMeter ? Number(formMeter) : undefined,
      meter_unit: formMeter ? formMeterUnit : undefined,
    });
    if (result.success) {
      setShowForm(false);
      setFormTankId('');
      setFormEquipment('');
      setFormLiters('');
      setFormMeter('');
      refetch();
    }
  }

  async function handleUpdateTank(input: Parameters<typeof updateTank>[0]) {
    const result = await updateTank(input);
    if (result.success) refetch();
    return result;
  }

  async function handleArchiveTank(input: Parameters<typeof archiveTank>[0]) {
    const result = await archiveTank(input);
    if (result.success) refetch();
    return result;
  }

  async function handleRestoreTank(input: Parameters<typeof restoreTank>[0]) {
    const result = await restoreTank(input);
    if (result.success) refetch();
    return result;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-soil-900">Zarzadzanie paliwem</h1>
          <DataSourceBadge source={source} loading={loading} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Nowe tankowanie
          </button>
          <button
            onClick={() => setShowTankForm(!showTankForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-soil-200 rounded-lg text-sm font-body font-medium text-soil-700 hover:bg-soil-50 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Dodaj zbiornik
          </button>
        </div>
      </div>

      {/* Section Navigation */}
      <InventoryNav />

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-soil-100" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-48 rounded-xl bg-soil-100" />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-soil-100" />
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Wartosc paliwa" value={Math.round(totalFuelValue).toLocaleString('pl-PL')} unit="PLN" />
            <StatCard label="Diesel (ON) na stanie" value={totalDiesel.toLocaleString('pl-PL')} unit={`/ ${totalCapacity.toLocaleString('pl-PL')} l`} />
            <StatCard label="Zuzycie (ostatnie 5)" value={recentUsage.toString()} unit="litrow" />
            <StatCard label="Zbiorniki" value={String(tanks.length)} unit="aktywnych" />
          </div>

          {/* Refueling form (toggle) */}
          {showForm && (
            <Card className="animate-fade-in-up border-2 border-field-200">
              <h3 className="font-display text-base font-bold text-soil-900 mb-4">Rejestracja tankowania</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Zbiornik</label>
                  <select
                    value={formTankId}
                    onChange={(e) => setFormTankId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  >
                    <option value="">Wybierz...</option>
                    {tanks.map((t) => <option key={t.id} value={t.id}>{t.name} ({fuelTypeLabels[t.fuel_type]})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Maszyna</label>
                  <select
                    value={formEquipment}
                    onChange={(e) => setFormEquipment(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  >
                    <option value="">Wybierz...</option>
                    <option>JD 6130R</option>
                    <option>Fendt 724 Vario</option>
                    <option>Samochod sluzbowy</option>
                    <option>New Holland T7.270</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Litry</label>
                  <input
                    type="number"
                    value={formLiters}
                    onChange={(e) => setFormLiters(e.target.value)}
                    placeholder="np. 120"
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Stan licznika</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formMeter}
                      onChange={(e) => setFormMeter(e.target.value)}
                      placeholder="np. 4521"
                      className="flex-1 px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                    />
                    <select
                      value={formMeterUnit}
                      onChange={(e) => setFormMeterUnit(e.target.value as 'mth' | 'km')}
                      className="w-20 px-2 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                    >
                      <option>mth</option>
                      <option>km</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-body font-medium text-soil-600 hover:text-soil-800 transition-colors">Anuluj</button>
                <button
                  onClick={handleSubmitRefueling}
                  disabled={submitting || !formTankId || !formLiters}
                  className="px-4 py-2 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Zapisywanie...' : 'Zapisz tankowanie'}
                </button>
              </div>
            </Card>
          )}

          {showTankForm && (
            <Card className="animate-fade-in-up border-2 border-harvest-200">
              <h3 className="font-display text-base font-bold text-soil-900 mb-4">Nowy zbiornik paliwa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Nazwa</label>
                  <input
                    type="text"
                    value={tankName}
                    onChange={(e) => setTankName(e.target.value)}
                    placeholder="np. Zbiornik ON"
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Typ paliwa</label>
                  <select
                    value={tankFuelType}
                    onChange={(e) => setTankFuelType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  >
                    <option value="diesel">Diesel (ON)</option>
                    <option value="adblue">AdBlue</option>
                    <option value="gasoline">Benzyna</option>
                    <option value="lpg">LPG</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Pojemnosc (l)</label>
                  <input
                    type="number"
                    value={tankCapacity}
                    onChange={(e) => setTankCapacity(e.target.value)}
                    placeholder="np. 5000"
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Aktualny stan (l)</label>
                  <input
                    type="number"
                    value={tankLevel}
                    onChange={(e) => setTankLevel(e.target.value)}
                    placeholder="= pojemnosc"
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Cena/l (PLN)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={tankCost}
                    onChange={(e) => setTankCost(e.target.value)}
                    placeholder="np. 6.85"
                    className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowTankForm(false)} className="px-4 py-2 text-sm font-body font-medium text-soil-600 hover:text-soil-800 transition-colors">Anuluj</button>
                <button
                  onClick={handleCreateTank}
                  disabled={creatingTank || !tankName || !tankCapacity}
                  className="px-4 py-2 bg-harvest-600 text-white rounded-lg text-sm font-body font-medium hover:bg-harvest-700 transition-colors disabled:opacity-50"
                >
                  {creatingTank ? 'Tworzenie...' : 'Utworz zbiornik'}
                </button>
              </div>
            </Card>
          )}

          {/* Tanks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tanks.map((tank) => (
              <FuelTankCard
                key={tank.id}
                tank={tank}
                onUpdate={handleUpdateTank}
                onArchive={handleArchiveTank}
                onRestore={handleRestoreTank}
                revisions={historyTankId === tank.id ? revisions : []}
                revisionsLoading={historyTankId === tank.id ? revisionsLoading : false}
                onLoadHistory={() => { setHistoryTankId(tank.id); refetchHistory(); }}
                updating={updatingTank}
                archiving={archivingTank}
                restoring={restoringTank}
              />
            ))}
          </div>

          {/* Refueling History */}
          <Card className="animate-fade-in-up" padding="none">
            <div className="p-5 pb-3">
              <h3 className="font-display text-base font-bold text-soil-900">Historia tankowan</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-soil-100">
                    <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Data</th>
                    <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Maszyna</th>
                    <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Litry</th>
                    <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Stan licznika</th>
                    <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Koszt</th>
                    <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Rejestrujacy</th>
                  </tr>
                </thead>
                <tbody>
                  {refuelings.map((ref) => (
                    <tr key={ref.id} className="border-b border-soil-50 hover:bg-soil-50 transition-colors">
                      <td className="px-5 py-3 font-body text-sm text-soil-900">
                        {formatDate(ref.created_at)}
                        <span className="text-soil-400 ml-1">{formatTime(ref.created_at)}</span>
                      </td>
                      <td className="px-3 py-3 font-body text-sm font-medium text-soil-900">{ref.equipment_name}</td>
                      <td className="px-3 py-3 text-right font-mono text-sm font-semibold text-soil-900 tabular-nums">{ref.quantity_liters} l</td>
                      <td className="px-3 py-3 text-right font-mono text-xs text-soil-500 tabular-nums">
                        {ref.meter_reading?.toLocaleString('pl-PL')} {ref.meter_unit}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">{(ref.total_cost ?? 0).toFixed(2)} zl</td>
                      <td className="px-5 py-3 font-body text-xs text-soil-500">{ref.created_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
