'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { SowingCropForm } from './sowing-crop-form';
import { getFieldCropForSeason } from '@/lib/mock-data/crop-rotation-utils';
import type { CropRotationEntry, MockField, FieldPartition } from '@/lib/mock-data/types';

interface SowingMapSidePanelProps {
  field: (MockField & { farm_id: string }) | null;
  season: string;
  cropRotations: CropRotationEntry[];
  fieldPartitions: FieldPartition[];
  isEditable: boolean;
  onSaveEntry: (entry: CropRotationEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onClose: () => void;
  onSplitField?: (fieldId: string) => void;
  onMergePartitions?: (fieldId: string) => void;
  onResplit?: (fieldId: string) => void;
  onSplitPartition?: (fieldId: string, partitionId: string) => void;
}

export function SowingMapSidePanel({
  field,
  season,
  cropRotations,
  fieldPartitions,
  isEditable,
  onSaveEntry,
  onDeleteEntry,
  onClose,
  onSplitField,
  onMergePartitions,
  onResplit,
  onSplitPartition,
}: SowingMapSidePanelProps) {
  const isOpen = field != null;

  // Partitions for this field in this season
  const partitions = useMemo(() => {
    if (!field) return [];
    return fieldPartitions
      .filter((p) => p.field_id === field.id && p.season === season)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [field, fieldPartitions, season]);

  const isSplitField = partitions.length > 0;

  // Active partition tab
  const [activePartitionIdx, setActivePartitionIdx] = useState(0);

  // Reset tab when field changes
  const fieldId = field?.id;
  const [prevFieldId, setPrevFieldId] = useState(fieldId);
  if (fieldId !== prevFieldId) {
    setPrevFieldId(fieldId);
    setActivePartitionIdx(0);
  }

  // Get entry/entries for this field
  const normalEntry = useMemo(() => {
    if (!field || isSplitField) return undefined;
    return getFieldCropForSeason(cropRotations, field.id, season);
  }, [field, cropRotations, season, isSplitField]);

  const partitionEntries = useMemo(() => {
    if (!field || !isSplitField) return [];
    return partitions.map((p) =>
      cropRotations.find(
        (e) => e.field_id === field.id && e.season === season && e.seasonType === 'main' && e.partition_id === p.id,
      ),
    );
  }, [field, cropRotations, season, partitions, isSplitField]);

  const handleSave = useCallback((entry: CropRotationEntry) => {
    if (isSplitField && partitions[activePartitionIdx]) {
      // Attach partition_id to the entry
      onSaveEntry({ ...entry, partition_id: partitions[activePartitionIdx].id });
    } else {
      onSaveEntry(entry);
    }
  }, [isSplitField, partitions, activePartitionIdx, onSaveEntry]);

  const hasBoundary = field?.boundary != null;

  return (
    <div
      className={`
        absolute top-0 right-0 h-full w-[400px] max-w-full
        bg-white border-l border-soil-200 shadow-xl
        transition-transform duration-300 ease-in-out z-20
        overflow-y-auto
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}
    >
      {field && (
        <div className="p-4 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-soil-900 font-body">
                {field.name}
              </h3>
              <p className="text-sm text-soil-500 font-body mt-0.5">
                {field.area_ha.toFixed(1)} ha
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-soil-100 text-soil-400 hover:text-soil-600 transition-colors"
              aria-label="Zamknij panel"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Partition tabs (if split field) */}
          {isSplitField && (
            <div className="flex gap-1 border-b border-soil-200 pb-0">
              {partitions.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePartitionIdx(idx)}
                  className={`
                    px-3 py-2 text-sm font-body font-medium rounded-t-lg border-b-2 transition-colors
                    ${activePartitionIdx === idx
                      ? 'text-field-700 border-field-600 bg-field-50'
                      : 'text-soil-500 border-transparent hover:text-soil-700 hover:bg-soil-50'
                    }
                  `}
                >
                  {p.displayName}
                  <span className="ml-1.5 text-xs text-soil-400">
                    {p.areaHectares.toFixed(1)} ha
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Crop form */}
          {isEditable ? (
            <Card className="border border-soil-200">
              {isSplitField ? (
                <SowingCropForm
                  key={`${field.id}-${partitions[activePartitionIdx]?.id}`}
                  fieldId={field.id}
                  farmId={field.farm_id}
                  areaHa={partitions[activePartitionIdx]?.areaHectares ?? field.area_ha}
                  entry={partitionEntries[activePartitionIdx]}
                  season={season}
                  allEntries={cropRotations}
                  onSave={handleSave}
                  onCancel={onClose}
                />
              ) : (
                <SowingCropForm
                  key={field.id}
                  fieldId={field.id}
                  farmId={field.farm_id}
                  areaHa={field.area_ha}
                  entry={normalEntry}
                  season={season}
                  allEntries={cropRotations}
                  onSave={onSaveEntry}
                  onCancel={onClose}
                />
              )}
            </Card>
          ) : (
            <div className="p-3 bg-soil-50 border border-soil-200 rounded-card">
              <p className="text-sm text-soil-500 font-body">
                Edycja niedostepna — plan nie jest w statusie &quot;Szkic&quot;.
              </p>
              {isSplitField && partitionEntries[activePartitionIdx] && (
                <div className="mt-2 text-sm font-body text-soil-700">
                  <strong>Uprawa:</strong> {partitionEntries[activePartitionIdx]?.crop ?? '—'}
                  <br />
                  <strong>Odmiana:</strong> {partitionEntries[activePartitionIdx]?.variety ?? '—'}
                </div>
              )}
              {!isSplitField && normalEntry && (
                <div className="mt-2 text-sm font-body text-soil-700">
                  <strong>Uprawa:</strong> {normalEntry.crop}
                  <br />
                  <strong>Odmiana:</strong> {normalEntry.variety ?? '—'}
                </div>
              )}
            </div>
          )}

          {/* Split / Re-split / Merge buttons */}
          {isEditable && (
            <div className="space-y-2">
              {!isSplitField && (
                <button
                  type="button"
                  onClick={() => onSplitField?.(field.id)}
                  disabled={!hasBoundary}
                  className="w-full px-4 py-2.5 border border-dashed border-soil-300 rounded-button text-sm font-body font-medium text-soil-600 hover:bg-soil-50 hover:border-soil-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Podziel pole
                  {!hasBoundary && (
                    <span className="text-xs text-soil-400 ml-1">(brak granic)</span>
                  )}
                </button>
              )}

              {isSplitField && onResplit && (
                <button
                  type="button"
                  onClick={() => onResplit(field.id)}
                  disabled={!hasBoundary}
                  className="w-full px-4 py-2.5 border border-dashed border-soil-300 rounded-button text-sm font-body font-medium text-soil-600 hover:bg-soil-50 hover:border-soil-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="18" rx="2" />
                    <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="3 2" />
                  </svg>
                  Podziel ponownie
                </button>
              )}

              {isSplitField && onSplitPartition && partitions[activePartitionIdx]?.boundary && (
                <button
                  type="button"
                  onClick={() => onSplitPartition(field.id, partitions[activePartitionIdx].id)}
                  className="w-full px-4 py-2 border border-dashed border-field-300 rounded-button text-sm font-body font-medium text-field-600 hover:bg-field-50 hover:border-field-400 transition-colors flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="18" rx="2" />
                    <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="3 2" />
                  </svg>
                  Podziel partycje {partitions[activePartitionIdx]?.label}
                </button>
              )}

              {isSplitField && onMergePartitions && (
                <button
                  type="button"
                  onClick={() => onMergePartitions(field.id)}
                  className="w-full px-4 py-2 border border-dashed border-harvest-300 rounded-button text-sm font-body font-medium text-harvest-700 hover:bg-harvest-50 hover:border-harvest-400 transition-colors flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <ellipse cx="10" cy="12" rx="3" ry="4" />
                    <ellipse cx="14" cy="12" rx="3" ry="4" />
                  </svg>
                  Polacz partycje
                </button>
              )}
            </div>
          )}

          {/* Delete entry button */}
          {isEditable && normalEntry && !isSplitField && (
            <button
              type="button"
              onClick={() => onDeleteEntry(normalEntry.id)}
              className="w-full px-4 py-2 border border-red-200 rounded-button text-sm font-body font-medium text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />
              </svg>
              Usun uprawe
            </button>
          )}
        </div>
      )}
    </div>
  );
}
