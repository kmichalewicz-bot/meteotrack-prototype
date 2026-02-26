'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SowingInlineEditRow } from './sowing-inline-edit-row';
import type { CropRotationEntry, CropRotationStatus, CropGroup, MockField, FieldPartition } from '@/lib/mock-data/types';
import type { RotationWarning } from '@/lib/mock-data/rotation-rules';

const statusLabels: Record<CropRotationStatus, string> = {
  planned: 'Planowany',
  sown: 'Zasiany',
  growing: 'Rosnie',
  harvested: 'Zebrany',
  failed: 'Nieudany',
};

const statusVariant: Record<CropRotationStatus, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  planned: 'neutral',
  sown: 'info',
  growing: 'success',
  harvested: 'success',
  failed: 'error',
};

const groupLabels: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

type SortKey = 'field' | 'crop' | 'variety' | 'group' | 'status' | 'sowing' | 'ha';
type SortDir = 'asc' | 'desc';

const statusOrder: Record<CropRotationStatus, number> = {
  planned: 0,
  sown: 1,
  growing: 2,
  harvested: 3,
  failed: 4,
};

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" className={`inline ml-1 transition-transform ${active ? 'opacity-100' : 'opacity-30'} ${active && dir === 'desc' ? 'rotate-180' : ''}`}>
      <path d="M5 2L8 6H2L5 2Z" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Trash icon (Lucide Trash2)
// ---------------------------------------------------------------------------

function Trash2Icon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Scissor icon for split button
// ---------------------------------------------------------------------------

function ScissorsIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export interface SeasonEntry {
  field: MockField & { farm_id: string };
  entry: CropRotationEntry | undefined;
  /** Partitions for this field in the selected season (empty if not split) */
  partitions?: FieldPartition[];
  /** Crop rotation entries for each partition */
  partitionEntries?: CropRotationEntry[];
}

interface SowingTableProps {
  filtered: SeasonEntry[];
  selectedSeason: string;
  allEntries: CropRotationEntry[];
  onSaveEntry: (entry: CropRotationEntry) => void;
  onDeleteEntry?: (entryId: string, fieldName: string) => void;
  warningsMap: Map<string, RotationWarning[]>;
  isEditable?: boolean;
  planStatus?: string;
  onMergePartitions?: (fieldId: string) => void;
  onResplit?: (fieldId: string) => void;
  onSplitField?: (fieldId: string) => void;
}

export function SowingTable({
  filtered,
  selectedSeason,
  allEntries,
  onSaveEntry,
  onDeleteEntry,
  warningsMap,
  isEditable = true,
  planStatus = 'draft',
  onMergePartitions,
  onResplit,
  onSplitField,
}: SowingTableProps) {
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('field');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [deleteConfirm, setDeleteConfirm] = useState<{ entryId: string; fieldName: string } | null>(null);
  const [mergeConfirm, setMergeConfirm] = useState<{ fieldId: string; fieldName: string } | null>(null);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = useMemo(() => {
    const compare = (a: SeasonEntry, b: SeasonEntry): number => {
      let cmp = 0;
      switch (sortKey) {
        case 'field':
          cmp = a.field.name.localeCompare(b.field.name, 'pl');
          break;
        case 'crop':
          cmp = (a.entry?.crop ?? '').localeCompare(b.entry?.crop ?? '', 'pl');
          break;
        case 'variety':
          cmp = (a.entry?.variety ?? '').localeCompare(b.entry?.variety ?? '', 'pl');
          break;
        case 'group':
          cmp = (a.entry?.cropGroup ?? '').localeCompare(b.entry?.cropGroup ?? '');
          break;
        case 'status':
          cmp = (statusOrder[a.entry?.status ?? 'planned'] ?? 0) - (statusOrder[b.entry?.status ?? 'planned'] ?? 0);
          break;
        case 'sowing':
          cmp = (a.entry?.sowing_date ?? '').localeCompare(b.entry?.sowing_date ?? '');
          break;
        case 'ha':
          cmp = a.field.area_ha - b.field.area_ha;
          break;
      }
      return sortDir === 'desc' ? -cmp : cmp;
    };
    return [...filtered].sort(compare);
  }, [filtered, sortKey, sortDir]);

  const handleSave = (entry: CropRotationEntry) => {
    onSaveEntry(entry);
    setEditingFieldId(null);
  };

  const handleDeleteClick = (e: React.MouseEvent, entryId: string, fieldName: string) => {
    e.stopPropagation();
    setDeleteConfirm({ entryId, fieldName });
  };

  const handleDeleteConfirm = () => {
    if (deleteConfirm) {
      onDeleteEntry?.(deleteConfirm.entryId, deleteConfirm.fieldName);
      setDeleteConfirm(null);
    }
  };

  const canDelete = isEditable && planStatus === 'draft';
  const deleteDisabledTooltip = planStatus === 'completed'
    ? 'Sezon zamkniety — nie mozna usuwac pol'
    : 'Cofnij plan do szkicu aby usunac pole';

  const thClass = 'text-left px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider select-none cursor-pointer hover:text-soil-700 transition-colors';

  return (
    <>
      <Card>
        <div className="overflow-x-auto -mx-4 px-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-soil-200">
                <th className={thClass} onClick={() => handleSort('field')}>
                  Pole<SortIcon active={sortKey === 'field'} dir={sortDir} />
                </th>
                <th className={thClass} onClick={() => handleSort('crop')}>
                  Uprawa<SortIcon active={sortKey === 'crop'} dir={sortDir} />
                </th>
                <th className={thClass} onClick={() => handleSort('variety')}>
                  Odmiana<SortIcon active={sortKey === 'variety'} dir={sortDir} />
                </th>
                <th className={thClass} onClick={() => handleSort('group')}>
                  Grupa<SortIcon active={sortKey === 'group'} dir={sortDir} />
                </th>
                <th className={thClass} onClick={() => handleSort('status')}>
                  Status<SortIcon active={sortKey === 'status'} dir={sortDir} />
                </th>
                <th className={thClass} onClick={() => handleSort('sowing')}>
                  Siew<SortIcon active={sortKey === 'sowing'} dir={sortDir} />
                </th>
                <th className={`${thClass} !text-right`} onClick={() => handleSort('ha')}>
                  ha<SortIcon active={sortKey === 'ha'} dir={sortDir} />
                </th>
                <th className="text-center px-3 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider w-10"></th>
                {onDeleteEntry && (
                  <th className="text-center px-2 py-2 text-xs font-body font-semibold text-soil-500 uppercase tracking-wider w-10"></th>
                )}
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ field, entry, partitions, partitionEntries }) => {
                const isSplit = (partitions?.length ?? 0) > 0;
                const fieldWarnings = warningsMap.get(field.id) ?? [];
                const hasWarnings = fieldWarnings.length > 0;
                const hasError = fieldWarnings.some((w) => w.severity === 'error');

                if (isSplit) {
                  // --- Flat partition rows (each partition as independent row) ---
                  return partitions!.map((partition, idx) => {
                    const pEntry = partitionEntries?.find((e) => e.partition_id === partition.id);
                    const pIsEditing = editingFieldId === partition.id;
                    const isFirst = idx === 0;

                    return (
                      <React.Fragment key={partition.id}>
                        <tr
                          className={`border-b border-soil-50 hover:bg-soil-50 transition-colors ${isEditable ? 'cursor-pointer' : ''} ${pIsEditing ? 'bg-field-50/50' : ''}`}
                          onClick={() => isEditable && setEditingFieldId(pIsEditing ? null : partition.id)}
                        >
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/fields/${field.id}`}
                                className="font-body font-semibold text-soil-900 hover:text-field-700 transition-colors"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {field.name} <span className="text-field-700 font-mono">{partition.label}</span>
                              </Link>
                              {isFirst && isEditable && (
                                <div className="flex items-center gap-0.5 ml-1">
                                  {onResplit && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); onResplit(field.id); }}
                                      className="p-1 rounded text-soil-400 hover:text-field-700 hover:bg-field-50 transition-colors"
                                      title="Podziel ponownie"
                                    >
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="2" y="3" width="20" height="18" rx="2" />
                                        <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="3 2" />
                                      </svg>
                                    </button>
                                  )}
                                  {onMergePartitions && partitionEntries.every((pe) => !pe || pe.status === 'planned') && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setMergeConfirm({ fieldId: field.id, fieldName: field.name }); }}
                                      className="p-1 rounded text-soil-400 hover:text-harvest-700 hover:bg-harvest-50 transition-colors"
                                      title="Polacz partycje"
                                    >
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                        <ellipse cx="10" cy="12" rx="3" ry="4" />
                                        <ellipse cx="14" cy="12" rx="3" ry="4" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 font-body text-soil-700">
                            {pEntry?.crop ?? (
                              isEditable ? (
                                <button
                                  type="button"
                                  className="text-field-700 hover:text-field-800 font-medium text-sm flex items-center gap-1"
                                  onClick={(e) => { e.stopPropagation(); setEditingFieldId(partition.id); }}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                                  Dodaj uprawę
                                </button>
                              ) : (
                                <span className="text-soil-400 text-xs">—</span>
                              )
                            )}
                          </td>
                          <td className="px-3 py-3 font-body text-soil-500 text-xs">
                            {pEntry?.variety ?? '—'}
                          </td>
                          <td className="px-3 py-3 text-xs font-body text-soil-500">
                            {pEntry ? groupLabels[pEntry.cropGroup] : '—'}
                          </td>
                          <td className="px-3 py-3">
                            {pEntry ? (
                              <Badge variant={statusVariant[pEntry.status]} size="sm">
                                {statusLabels[pEntry.status]}
                              </Badge>
                            ) : (
                              <span className="text-soil-400 text-xs">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-soil-500">
                            {formatDate(pEntry?.sowing_date)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-soil-700 font-medium">
                            {partition.areaHectares.toFixed(1)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {isFirst && hasWarnings && (
                              <span title={fieldWarnings.map((w) => w.message).join('\n')}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={hasError ? 'text-red-500' : 'text-harvest-600'}>
                                  <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                                </svg>
                              </span>
                            )}
                          </td>
                          {onDeleteEntry && <td className="px-2 py-3 text-center"></td>}
                        </tr>
                        {pIsEditing && isEditable && (
                          <tr className="bg-field-50/30">
                            <SowingInlineEditRow
                              field={{ ...field, name: partition.displayName, area_ha: partition.areaHectares }}
                              entry={pEntry}
                              season={selectedSeason}
                              allEntries={allEntries}
                              onSave={(e) => handleSave({ ...e, partition_id: partition.id })}
                              onCancel={() => setEditingFieldId(null)}
                            />
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  });
                }

                // --- Normal (non-split) field row ---
                const isEditing = editingFieldId === field.id;
                return (
                  <React.Fragment key={field.id}>
                    <tr
                      className={`border-b border-soil-50 hover:bg-soil-50 transition-colors ${isEditable ? 'cursor-pointer' : ''} ${isEditing ? 'bg-field-50/50' : ''}`}
                      onClick={() => isEditable && setEditingFieldId(isEditing ? null : field.id)}
                    >
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/fields/${field.id}`}
                            className="font-body font-semibold text-soil-900 hover:text-field-700 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {field.name}
                          </Link>
                          {isEditable && onSplitField && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onSplitField(field.id); }}
                              className="p-1 rounded text-soil-400 hover:text-field-700 hover:bg-field-50 transition-colors"
                              title="Podziel pole"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="3" width="20" height="18" rx="2" />
                                <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="3 2" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-body text-soil-700">
                        {entry?.crop ? (
                          entry.crop
                        ) : isEditable ? (
                          <button
                            type="button"
                            className="text-field-700 hover:text-field-800 font-medium text-sm flex items-center gap-1"
                            onClick={(e) => { e.stopPropagation(); setEditingFieldId(field.id); }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                            Dodaj uprawę
                          </button>
                        ) : (
                          <span className="text-soil-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-body text-soil-500 text-xs">
                        {entry?.variety ?? '—'}
                      </td>
                      <td className="px-3 py-3 text-xs font-body text-soil-500">
                        {entry ? groupLabels[entry.cropGroup] : '—'}
                      </td>
                      <td className="px-3 py-3">
                        {entry ? (
                          <Badge variant={statusVariant[entry.status]} size="sm">
                            {statusLabels[entry.status]}
                          </Badge>
                        ) : (
                          <span className="text-soil-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-soil-500">
                        {formatDate(entry?.sowing_date)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-soil-700 font-medium">
                        {field.area_ha.toFixed(1)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {hasWarnings && (
                          <span title={fieldWarnings.map((w) => w.message).join('\n')}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={hasError ? 'text-red-500' : 'text-harvest-600'}>
                              <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                            </svg>
                          </span>
                        )}
                      </td>
                      {onDeleteEntry && (
                        <td className="px-2 py-3 text-center">
                          {entry && (
                            canDelete ? (
                              <button
                                type="button"
                                onClick={(e) => handleDeleteClick(e, entry.id, field.name)}
                                className="p-1 rounded text-soil-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                title="Usun pole z planu"
                              >
                                <Trash2Icon />
                              </button>
                            ) : (
                              <span
                                className="inline-block p-1 text-soil-300 cursor-not-allowed"
                                title={deleteDisabledTooltip}
                              >
                                <Trash2Icon />
                              </span>
                            )
                          )}
                        </td>
                      )}
                    </tr>
                    {isEditing && isEditable && (
                      <tr className="bg-field-50/30">
                        <SowingInlineEditRow
                          field={field}
                          entry={entry}
                          season={selectedSeason}
                          allEntries={allEntries}
                          onSave={handleSave}
                          onCancel={() => setEditingFieldId(null)}
                        />
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Delete confirmation dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6 animate-fade-in-up">
            <h3 className="font-display text-lg text-soil-900 mb-2">Usun pole z planu</h3>
            <p className="text-sm font-body text-soil-500 mb-4">
              Czy na pewno chcesz usunac <strong>{deleteConfirm.fieldName}</strong> z planu zasiewow?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-sm font-body font-medium bg-red-600 text-white rounded-button hover:bg-red-700 transition-colors"
              >
                Usun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Merge partitions confirmation dialog */}
      {mergeConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6 animate-fade-in-up">
            <h3 className="font-display text-lg text-soil-900 mb-2">Polacz partycje</h3>
            <p className="text-sm font-body text-soil-500 mb-4">
              Czy na pewno chcesz polaczyc partycje pola <strong>{mergeConfirm.fieldName}</strong>?
              Wszystkie dane upraw przypisane do partycji zostana usuniete.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMergeConfirm(null)}
                className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={() => {
                  onMergePartitions?.(mergeConfirm.fieldId);
                  setMergeConfirm(null);
                }}
                className="px-4 py-2 text-sm font-body font-medium bg-field-700 text-white rounded-button hover:bg-field-800 transition-colors"
              >
                Polacz
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
