'use client';

import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import type { CropTypeConfig, CropGroup } from '@/lib/mock-data/types';
import { COBOR_VARIETIES } from '@/lib/mock-data/cobor-varieties';
import {
  callListCropCatalogVersions,
  callCreateCropCatalogVersion,
  callRollbackCropCatalogVersion,
  callSyncCropCatalogFromCoboru,
} from '@/lib/firebase-callable';
import { CropRow } from './_components/crop-row';

const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboze',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

const inputClasses =
  'w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors';

const labelClasses = 'text-sm font-medium text-soil-700 font-body mb-1.5 block';

const MONTH_NAMES = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paz', 'Lis', 'Gru'];

const btnPrimary = 'px-5 py-2 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body disabled:opacity-50 disabled:cursor-not-allowed';
const btnSecondary = 'px-5 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body';

interface VersionEntry {
  id: string;
  createdAt: string | null;
  createdBy: string;
  description: string;
  cropCount: number;
  varietyCount: number;
}

export default function CropConfigPage() {
  const { isSuperAdmin, cropCatalogConfig, setCropCatalogConfig } = useMockData();
  const [adding, setAdding] = useState(false);
  const [groupFilter, setGroupFilter] = useState<CropGroup | 'all'>('all');
  const [newCrop, setNewCrop] = useState({
    name: '',
    group: 'cereals' as CropGroup,
    isWinter: false,
    sowingMonthStart: 3,
    sowingMonthEnd: 4,
    harvestMonthStart: 7,
    harvestMonthEnd: 8,
  });

  // COBORU sync state
  const [showCoboruConfirm, setShowCoboruConfirm] = useState(false);
  const [coboruLoading, setCoboruLoading] = useState(false);
  const [coboruResult, setCoboruResult] = useState<{ added: number; updated: number; deactivated: number } | null>(null);

  // Version history state
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [checkpointDesc, setCheckpointDesc] = useState('');
  const [checkpointLoading, setCheckpointLoading] = useState(false);
  const [rollbackLoading, setRollbackLoading] = useState<string | null>(null);
  const [rollbackConfirm, setRollbackConfirm] = useState<string | null>(null);

  // Load versions
  const loadVersions = useCallback(async () => {
    setVersionsLoading(true);
    try {
      const res = await callListCropCatalogVersions();
      setVersions(res.data.versions);
    } catch {
      // Silently handle — versions may not exist yet
      setVersions([]);
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  // COBORU sync handler
  const handleCoboruSync = async () => {
    setCoboruLoading(true);
    setCoboruResult(null);
    try {
      const res = await callSyncCropCatalogFromCoboru({
        varieties: COBOR_VARIETIES,
        source: 'COBORU 2025',
      });
      setCoboruResult({ added: res.data.added, updated: res.data.updated, deactivated: res.data.deactivated });
      setShowCoboruConfirm(false);
    } catch {
      // error handling — keep panel open
    } finally {
      setCoboruLoading(false);
    }
  };

  // Checkpoint handler
  const handleCreateCheckpoint = async () => {
    if (!checkpointDesc.trim()) return;
    setCheckpointLoading(true);
    try {
      await callCreateCropCatalogVersion({ description: checkpointDesc.trim() });
      setCheckpointDesc('');
      await loadVersions();
    } catch {
      // silently handle
    } finally {
      setCheckpointLoading(false);
    }
  };

  // Rollback handler
  const handleRollback = async (versionId: string) => {
    setRollbackLoading(versionId);
    try {
      await callRollbackCropCatalogVersion({ versionId });
      setRollbackConfirm(null);
      await loadVersions();
    } catch {
      // silently handle
    } finally {
      setRollbackLoading(null);
    }
  };

  // Toggle version panel
  const toggleVersions = async () => {
    if (!showVersions) {
      await loadVersions();
    }
    setShowVersions((v) => !v);
  };

  if (!isSuperAdmin) {
    return (
      <div className="max-w-2xl mx-auto animate-fade-in-up">
        <Card>
          <div className="text-center py-12">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="mx-auto mb-4 text-red-400">
              <path d="M12 2C9.24 2 7 4.24 7 7V10H6C4.9 10 4 10.9 4 12V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V12C20 10.9 19.1 10 18 10H17V7C17 4.24 14.76 2 12 2ZM12 4C13.66 4 15 5.34 15 7V10H9V7C9 5.34 10.34 4 12 4ZM12 14C13.1 14 14 14.9 14 16C14 17.1 13.1 18 12 18C10.9 18 10 17.1 10 16C10 14.9 10.9 14 12 14Z" fill="currentColor" />
            </svg>
            <h2 className="font-display text-xl text-soil-900 mb-2">Brak dostepu</h2>
            <p className="text-soil-500 text-sm font-body">Ta strona jest dostepna tylko dla superadminow.</p>
          </div>
        </Card>
      </div>
    );
  }

  const filtered = groupFilter === 'all'
    ? cropCatalogConfig
    : cropCatalogConfig.filter((c) => c.group === groupFilter);

  const handleUpdate = (updated: CropTypeConfig) => {
    setCropCatalogConfig((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c)),
    );
  };

  const handleDelete = (id: string) => {
    setCropCatalogConfig((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAddCrop = () => {
    if (!newCrop.name.trim()) return;
    const crop: CropTypeConfig = {
      id: `crop-${Date.now()}`,
      name: newCrop.name.trim(),
      nameKey: newCrop.name.trim().toLowerCase().replace(/\s+/g, '_').replace(/[()]/g, ''),
      group: newCrop.group,
      isWinter: newCrop.isWinter,
      sowingMonthStart: newCrop.sowingMonthStart,
      sowingMonthEnd: newCrop.sowingMonthEnd,
      harvestMonthStart: newCrop.harvestMonthStart,
      harvestMonthEnd: newCrop.harvestMonthEnd,
      isActive: true,
      sortOrder: cropCatalogConfig.length + 1,
      varieties: [],
    };
    setCropCatalogConfig((prev) => [...prev, crop]);
    setNewCrop({ name: '', group: 'cereals', isWinter: false, sowingMonthStart: 3, sowingMonthEnd: 4, harvestMonthStart: 7, harvestMonthEnd: 8 });
    setAdding(false);
  };

  const activeCount = cropCatalogConfig.filter((c) => c.isActive).length;
  const totalVarieties = cropCatalogConfig.reduce((sum, c) => sum + c.varieties.length, 0);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl text-soil-900">Konfiguracja upraw</h1>
        <p className="text-soil-500 text-sm mt-1 font-body">Zarzadzaj typami upraw i odmianami (tylko superadmin)</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs text-soil-500 font-body uppercase tracking-wider">Wszystkie uprawy</p>
          <p className="text-2xl font-display text-soil-900 mt-1">{cropCatalogConfig.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-soil-500 font-body uppercase tracking-wider">Aktywne</p>
          <p className="text-2xl font-display text-field-700 mt-1">{activeCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-soil-500 font-body uppercase tracking-wider">Odmiany</p>
          <p className="text-2xl font-display text-soil-900 mt-1">{totalVarieties}</p>
        </Card>
      </div>

      {/* Action bar: COBORU sync + Checkpoint + Version history */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={() => { setShowCoboruConfirm(true); setCoboruResult(null); }}
            disabled={coboruLoading}
            className={btnPrimary}
          >
            Aktualizuj z COBORU 2025
          </button>
          <button
            type="button"
            onClick={toggleVersions}
            className={btnSecondary}
          >
            Historia wersji{versions.length > 0 ? ` (${versions.length})` : ''}
          </button>
        </div>

        {/* COBORU sync confirmation panel */}
        {showCoboruConfirm && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
            <p className="text-sm font-semibold text-amber-800 font-body">
              Aktualizacja odmian z bazy COBORU 2025
            </p>
            <p className="text-sm text-amber-700 font-body">
              Czy zaktualizowac odmiany z bazy COBORU 2025? Aktualna konfiguracja zostanie automatycznie zapisana jako snapshot.
            </p>
            <p className="text-xs text-amber-600 font-body">
              Zrodlo: {COBOR_VARIETIES.length} odmian z 9 gatunkow
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCoboruSync}
                disabled={coboruLoading}
                className={btnPrimary}
              >
                {coboruLoading ? 'Synchronizacja...' : 'Tak, zaktualizuj'}
              </button>
              <button
                type="button"
                onClick={() => setShowCoboruConfirm(false)}
                disabled={coboruLoading}
                className={btnSecondary}
              >
                Anuluj
              </button>
            </div>
          </div>
        )}

        {/* COBORU sync result */}
        {coboruResult && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm font-semibold text-green-800 font-body">Synchronizacja COBORU zakonczona</p>
            <p className="text-sm text-green-700 font-body mt-1">
              Dodano {coboruResult.added} odmian, zaktualizowano {coboruResult.updated}, dezaktywowano {coboruResult.deactivated}
            </p>
            <button
              type="button"
              onClick={() => setCoboruResult(null)}
              className="mt-2 text-xs text-green-600 hover:text-green-800 font-body underline"
            >
              Zamknij
            </button>
          </div>
        )}

        {/* Version history panel */}
        {showVersions && (
          <div className="mt-4 space-y-4">
            {/* Create checkpoint */}
            <div className="p-4 bg-soil-50 border border-soil-200 rounded-lg space-y-3">
              <p className="text-sm font-semibold text-soil-800 font-body">Zapisz checkpoint</p>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={checkpointDesc}
                  onChange={(e) => setCheckpointDesc(e.target.value)}
                  placeholder="Opis checkpointu, np. 'Przed zmianami odmian kukurydzy'"
                  className={inputClasses}
                />
                <button
                  type="button"
                  onClick={handleCreateCheckpoint}
                  disabled={checkpointLoading || !checkpointDesc.trim()}
                  className={btnPrimary + ' whitespace-nowrap'}
                >
                  {checkpointLoading ? 'Zapisywanie...' : 'Zapisz'}
                </button>
              </div>
            </div>

            {/* Version list */}
            {versionsLoading ? (
              <div className="text-center py-4">
                <p className="text-soil-400 text-sm font-body">Ladowanie wersji...</p>
              </div>
            ) : versions.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-soil-400 text-sm font-body">Brak zapisanych wersji</p>
              </div>
            ) : (
              <div className="border border-soil-200 rounded-lg overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-soil-200 bg-soil-50">
                      <th className="px-4 py-2 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Data</th>
                      <th className="px-4 py-2 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Opis</th>
                      <th className="px-4 py-2 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Uprawy</th>
                      <th className="px-4 py-2 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Odmiany</th>
                      <th className="px-4 py-2 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Akcja</th>
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((v) => (
                      <tr key={v.id} className="border-b border-soil-100 last:border-b-0">
                        <td className="px-4 py-2.5 text-sm text-soil-700 font-body whitespace-nowrap">
                          {v.createdAt ? new Date(v.createdAt).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-sm text-soil-800 font-body">{v.description}</td>
                        <td className="px-4 py-2.5 text-sm text-soil-600 font-body text-center">{v.cropCount}</td>
                        <td className="px-4 py-2.5 text-sm text-soil-600 font-body text-center">{v.varietyCount}</td>
                        <td className="px-4 py-2.5">
                          {rollbackConfirm === v.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleRollback(v.id)}
                                disabled={rollbackLoading === v.id}
                                className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-button transition-colors font-body disabled:opacity-50"
                              >
                                {rollbackLoading === v.id ? 'Przywracanie...' : 'Potwierdz'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRollbackConfirm(null)}
                                className="px-3 py-1 border border-soil-200 text-soil-600 text-xs font-medium rounded-button transition-colors font-body"
                              >
                                Nie
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRollbackConfirm(v.id)}
                              disabled={rollbackLoading !== null}
                              className="px-3 py-1 border border-soil-200 text-soil-600 hover:bg-soil-50 text-xs font-medium rounded-button transition-colors font-body disabled:opacity-50"
                            >
                              Przywroc
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Filter + Add */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-soil-700 font-body">Grupa:</label>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as CropGroup | 'all')}
              className="px-3 py-2 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            >
              <option value="all">Wszystkie</option>
              {Object.entries(GROUP_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={btnPrimary}
          >
            + Dodaj uprawe
          </button>
        </div>

        {/* Add form */}
        {adding && (
          <div className="mb-4 p-4 bg-soil-50 border border-soil-200 rounded-lg space-y-3">
            <p className="text-sm font-semibold text-soil-800 font-body">Nowa uprawa</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClasses}>Nazwa</label>
                <input type="text" value={newCrop.name} onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })} placeholder="np. Soja" className={inputClasses} />
              </div>
              <div>
                <label className={labelClasses}>Grupa</label>
                <select value={newCrop.group} onChange={(e) => setNewCrop({ ...newCrop, group: e.target.value as CropGroup })} className={inputClasses}>
                  {Object.entries(GROUP_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Typ</label>
                <select value={newCrop.isWinter ? 'winter' : 'spring'} onChange={(e) => setNewCrop({ ...newCrop, isWinter: e.target.value === 'winter' })} className={inputClasses}>
                  <option value="spring">Jary</option>
                  <option value="winter">Ozimy</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Siew od</label>
                <select value={newCrop.sowingMonthStart} onChange={(e) => setNewCrop({ ...newCrop, sowingMonthStart: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Siew do</label>
                <select value={newCrop.sowingMonthEnd} onChange={(e) => setNewCrop({ ...newCrop, sowingMonthEnd: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Zbiory od</label>
                <select value={newCrop.harvestMonthStart} onChange={(e) => setNewCrop({ ...newCrop, harvestMonthStart: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Zbiory do</label>
                <select value={newCrop.harvestMonthEnd} onChange={(e) => setNewCrop({ ...newCrop, harvestMonthEnd: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleAddCrop} disabled={!newCrop.name.trim()} className={btnPrimary}>Dodaj</button>
              <button type="button" onClick={() => setAdding(false)} className={btnSecondary}>Anuluj</button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-soil-200">
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Nazwa</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Grupa</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Typ</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Miesiace siewu</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Miesiace zbiorow</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Aktywna</th>
                <th className="px-4 py-3 text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Akcje</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((crop) => (
                <CropRow key={crop.id} crop={crop} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-8">
              <p className="text-soil-400 text-sm font-body">Brak upraw w wybranej grupie</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
