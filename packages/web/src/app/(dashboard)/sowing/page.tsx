'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import { CROP_CATALOG } from '@/lib/mock-data/crop-catalog';
import { getCurrentSeason, nextSeason, prevSeason, getFieldCropForSeason } from '@/lib/mock-data/crop-rotation-utils';
import { checkRotationWarningsEnhanced } from '@/lib/mock-data/rotation-rules';
import type { CropRotationEntry, SeasonPlanStatus, FieldPartition } from '@/lib/mock-data/types';
import type { RotationWarning } from '@/lib/mock-data/rotation-rules';

import type { ViewMode } from '@/components/ui/view-toggle';
import { SowingHeader } from './_components/sowing-header';
import { SowingSummaryCards } from './_components/sowing-summary-cards';
import { SowingGroupBreakdown } from './_components/sowing-group-breakdown';
import { SowingTable } from './_components/sowing-table';
import { SowingCropMap } from './_components/sowing-crop-map';
import { SowingAreaCharts } from './_components/sowing-area-charts';
import { SowingSeasonComparison } from './_components/sowing-season-comparison';
import { SowingTimeline } from './_components/sowing-timeline';
import { SowingPlanStatusBar } from './_components/sowing-plan-status-bar';
import { SowingPlanMap } from './_components/sowing-plan-map';
import { SowingMapSidePanel } from './_components/sowing-map-side-panel';
import { FieldSplitEditor } from './_components/field-split-editor';
import { SimpleFieldSplitEditor } from './_components/simple-field-split-editor';
import { SplitPreviewPanel } from './_components/split-preview-panel';

export default function SowingPage() {
  const { allFields, cropRotations, setCropRotations, fieldPartitions, setFieldPartitions, seasonPlanStatuses, setSeasonPlanStatus } = useMockData();

  // ---------------------------------------------------------------------------
  // Seasons
  // ---------------------------------------------------------------------------
  const currentSeason = useMemo(() => getCurrentSeason(), []);
  const [seasons, setSeasons] = useState(() => {
    const prev2 = prevSeason(prevSeason(currentSeason));
    const prev1 = prevSeason(currentSeason);
    const next1 = nextSeason(currentSeason);
    const next2 = nextSeason(next1);
    return [prev2, prev1, currentSeason, next1, next2];
  });

  // ---------------------------------------------------------------------------
  // Filters + view mode
  // ---------------------------------------------------------------------------
  const [selectedSeason, setSelectedSeason] = useState(currentSeason);
  const [cropFilter, setCropFilter] = useState('all');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [splitFieldId, setSplitFieldId] = useState<string | null>(null);
  const [splitPartitionId, setSplitPartitionId] = useState<string | null>(null);
  const [splitResult, setSplitResult] = useState<{ polygons: GeoJSON.Polygon[]; areas: number[] } | null>(null);
  const [addSeasonDialog, setAddSeasonDialog] = useState<{ newSeason: string; prevSeason: string } | null>(null);

  // ---------------------------------------------------------------------------
  // Season entries
  // ---------------------------------------------------------------------------
  const seasonEntries = useMemo(() => {
    return allFields.map((field) => {
      // Check if field has partitions for this season
      const partitions = fieldPartitions
        .filter((p) => p.field_id === field.id && p.season === selectedSeason)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      if (partitions.length > 0) {
        // Split field: get entries linked to partitions
        const partitionEntries = cropRotations.filter(
          (e) => e.field_id === field.id && e.season === selectedSeason && e.seasonType === 'main' && e.partition_id,
        );
        return { field, entry: undefined, partitions, partitionEntries };
      }

      // Normal field: single entry
      const entry = getFieldCropForSeason(cropRotations, field.id, selectedSeason);
      return { field, entry, partitions: [], partitionEntries: [] };
    });
  }, [allFields, cropRotations, fieldPartitions, selectedSeason]);

  // Filtered by crop (including partition crops)
  const filtered = useMemo(() => {
    if (cropFilter === 'all') return seasonEntries;
    return seasonEntries.filter((e) => {
      if (e.entry?.crop === cropFilter) return true;
      // For split fields, check partition entries
      if (e.partitionEntries?.some((pe) => pe.crop === cropFilter)) return true;
      return false;
    });
  }, [seasonEntries, cropFilter]);

  // Unique crops (including from partitions)
  const uniqueCrops = useMemo(() => {
    const crops = new Set<string>();
    for (const e of seasonEntries) {
      if (e.entry?.crop) crops.add(e.entry.crop);
      for (const pe of e.partitionEntries ?? []) {
        if (pe.crop) crops.add(pe.crop);
      }
    }
    return [...crops].sort();
  }, [seasonEntries]);

  // ---------------------------------------------------------------------------
  // Stats
  // ---------------------------------------------------------------------------
  const stats = useMemo(() => {
    // Collect all crop entries (both regular and partition-based)
    const allCropEntries: import('@/lib/mock-data/types').CropRotationEntry[] = [];
    let withEntryCount = 0;

    for (const se of seasonEntries) {
      const isSplit = (se.partitions?.length ?? 0) > 0;
      if (isSplit) {
        // Split field counts as "with entry" if all partitions have entries
        const pEntries = se.partitionEntries ?? [];
        if (pEntries.length > 0) {
          withEntryCount++;
          allCropEntries.push(...pEntries);
        }
      } else if (se.entry) {
        withEntryCount++;
        allCropEntries.push(se.entry);
      }
    }

    const byStatus: Record<string, number> = {};
    const byGroup: Record<string, number> = {};
    for (const e of allCropEntries) {
      byStatus[e.status] = (byStatus[e.status] ?? 0) + 1;
      byGroup[e.cropGroup] = (byGroup[e.cropGroup] ?? 0) + 1;
    }

    const totalAreaHa = seasonEntries.reduce((sum, e) => sum + e.field.area_ha, 0);
    const areaWithPlanHa = seasonEntries.reduce((sum, se) => {
      const isSplit = (se.partitions?.length ?? 0) > 0;
      if (isSplit && (se.partitionEntries?.length ?? 0) > 0) return sum + se.field.area_ha;
      if (!isSplit && se.entry) return sum + se.field.area_ha;
      return sum;
    }, 0);

    return {
      total: seasonEntries.length,
      withEntry: withEntryCount,
      withoutEntry: seasonEntries.length - withEntryCount,
      byStatus,
      byGroup,
      totalAreaHa,
      areaWithPlanHa,
    };
  }, [seasonEntries]);

  // ---------------------------------------------------------------------------
  // Entry map (fieldId → entry) for map & charts
  // ---------------------------------------------------------------------------
  const entryMap = useMemo(() => {
    const map = new Map<string, CropRotationEntry>();
    for (const { field, entry } of seasonEntries) {
      if (entry) map.set(field.id, entry);
    }
    return map;
  }, [seasonEntries]);

  // ---------------------------------------------------------------------------
  // Warnings map (fieldId → warnings)
  // ---------------------------------------------------------------------------
  const warningsMap = useMemo(() => {
    const map = new Map<string, RotationWarning[]>();
    for (const { field, entry } of seasonEntries) {
      if (!entry) continue;
      const catalogEntry = CROP_CATALOG.find((c) => c.name === entry.crop);
      if (!catalogEntry) continue;
      const warnings = checkRotationWarningsEnhanced(cropRotations, field.id, catalogEntry, selectedSeason);
      if (warnings.length > 0) {
        map.set(field.id, warnings);
      }
    }
    return map;
  }, [seasonEntries, cropRotations, selectedSeason]);

  // ---------------------------------------------------------------------------
  // Save handler
  // ---------------------------------------------------------------------------
  const handleSaveEntry = useCallback((entry: CropRotationEntry) => {
    setCropRotations((prev) => {
      const idx = prev.findIndex((e) => e.id === entry.id);
      if (idx >= 0) return [...prev.slice(0, idx), entry, ...prev.slice(idx + 1)];
      return [...prev, entry];
    });
  }, [setCropRotations]);

  // ---------------------------------------------------------------------------
  // Delete handler
  // ---------------------------------------------------------------------------
  const handleDeleteEntry = useCallback((entryId: string) => {
    setCropRotations((prev) => prev.filter((e) => e.id !== entryId));
  }, [setCropRotations]);

  // ---------------------------------------------------------------------------
  // Plan status
  // ---------------------------------------------------------------------------
  const planStatus: SeasonPlanStatus = seasonPlanStatuses[selectedSeason] ?? 'draft';
  const isEditable = planStatus === 'draft';
  const hasAnyEntries = stats.withEntry > 0;
  const hasAnySown = seasonEntries.some((e) => e.entry?.status === 'sown' || e.entry?.status === 'growing');

  const handlePlanStatusChange = useCallback((newStatus: SeasonPlanStatus) => {
    setSeasonPlanStatus(selectedSeason, newStatus);
  }, [selectedSeason, setSeasonPlanStatus]);

  const handleRevertToDraft = useCallback((reason: string) => {
    // In production, this would call callRevertSeasonPlanToDraft({ farmId, season, reason })
    // For now, update local mock state
    setSeasonPlanStatus(selectedSeason, 'draft');
  }, [selectedSeason, setSeasonPlanStatus]);

  // ---------------------------------------------------------------------------
  // Field split handlers
  // ---------------------------------------------------------------------------
  const handleStartSplit = useCallback((fieldId: string) => {
    setSplitFieldId(fieldId);
    setSplitResult(null);
    setSelectedFieldId(null);
  }, []);

  const handleSplitComplete = useCallback((result: { polygons: GeoJSON.Polygon[]; areas: number[] }) => {
    setSplitResult(result);
  }, []);

  const handleSplitConfirm = useCallback((partitions: Omit<FieldPartition, 'id'>[]) => {
    const seasonShort = selectedSeason.replace('/', '');

    if (splitPartitionId) {
      // --- Splitting a specific partition (A → A1, A2) ---
      const originalPartition = fieldPartitions.find((p) => p.id === splitPartitionId);
      if (!originalPartition) return;

      const baseLabel = originalPartition.label;
      const newPartitions: FieldPartition[] = partitions.map((p, i) => ({
        ...p,
        id: `fp-${p.field_id}-${seasonShort}-${baseLabel.toLowerCase()}${i + 1}`,
        label: `${baseLabel}${i + 1}`,
        displayName: `${originalPartition.displayName.replace(` — ${baseLabel}`, '')} — ${baseLabel}${i + 1}`,
        sortOrder: originalPartition.sortOrder + i * 0.1,
      }));

      // Replace original partition with sub-partitions
      setFieldPartitions((prev) => {
        const withoutOriginal = prev.filter((p) => p.id !== splitPartitionId);
        return [...withoutOriginal, ...newPartitions].sort((a, b) => a.sortOrder - b.sortOrder);
      });

      // Transfer crop data: first sub-partition inherits, rest start empty
      const originalEntry = cropRotations.find((e) => e.partition_id === splitPartitionId);
      if (originalEntry) {
        const inheritedEntry: CropRotationEntry = {
          ...originalEntry,
          id: `cr-${originalEntry.field_id}-${seasonShort}-${baseLabel.toLowerCase()}1`,
          partition_id: newPartitions[0].id,
        };
        setCropRotations((prev) => [
          ...prev.filter((e) => e.partition_id !== splitPartitionId),
          inheritedEntry,
        ]);
      } else {
        // No existing entry — just remove old partition reference
        setCropRotations((prev) =>
          prev.filter((e) => e.partition_id !== splitPartitionId),
        );
      }
    } else {
      // --- Splitting the whole field ---
      const newPartitions: FieldPartition[] = partitions.map((p, i) => ({
        ...p,
        id: `fp-${p.field_id}-${seasonShort}-${String.fromCharCode(97 + i)}`,
      }));

      setFieldPartitions((prev) => [...prev, ...newPartitions]);

      // Transfer crop data: partition A inherits existing entry, rest empty
      if (splitFieldId) {
        const existingEntry = cropRotations.find(
          (e) => e.field_id === splitFieldId && e.season === selectedSeason && e.seasonType === 'main' && !e.partition_id,
        );

        if (existingEntry) {
          const inheritedEntry: CropRotationEntry = {
            ...existingEntry,
            id: `cr-${splitFieldId}-${seasonShort}-a`,
            partition_id: newPartitions[0].id,
          };
          setCropRotations((prev) => [
            ...prev.filter((e) => !(e.field_id === splitFieldId && e.season === selectedSeason && e.seasonType === 'main' && !e.partition_id)),
            inheritedEntry,
          ]);
        } else {
          // No existing entry — just clean up
          setCropRotations((prev) =>
            prev.filter((e) => !(e.field_id === splitFieldId && e.season === selectedSeason && e.seasonType === 'main' && !e.partition_id)),
          );
        }
      }
    }

    setSplitFieldId(null);
    setSplitPartitionId(null);
    setSplitResult(null);
  }, [selectedSeason, splitFieldId, splitPartitionId, fieldPartitions, cropRotations, setFieldPartitions, setCropRotations]);

  const handleSplitCancel = useCallback(() => {
    setSplitFieldId(null);
    setSplitPartitionId(null);
    setSplitResult(null);
  }, []);

  // ---------------------------------------------------------------------------
  // Merge partitions handler
  // ---------------------------------------------------------------------------
  const handleMergePartitions = useCallback((fieldId: string) => {
    // Remove all partitions for this field in selected season
    setFieldPartitions((prev) =>
      prev.filter((p) => !(p.field_id === fieldId && p.season === selectedSeason)),
    );
    // Remove all partition-linked crop rotation entries
    setCropRotations((prev) =>
      prev.filter((e) => !(e.field_id === fieldId && e.season === selectedSeason && e.partition_id)),
    );
  }, [selectedSeason, setFieldPartitions, setCropRotations]);

  // ---------------------------------------------------------------------------
  // Re-split handler (merge existing partitions then open split editor on whole field)
  // ---------------------------------------------------------------------------
  const handleResplit = useCallback((fieldId: string) => {
    // Merge existing partitions first
    setFieldPartitions((prev) =>
      prev.filter((p) => !(p.field_id === fieldId && p.season === selectedSeason)),
    );
    setCropRotations((prev) =>
      prev.filter((e) => !(e.field_id === fieldId && e.season === selectedSeason && e.partition_id)),
    );
    // Open split editor on the whole field
    setSplitFieldId(fieldId);
    setSplitPartitionId(null);
    setSplitResult(null);
    setSelectedFieldId(null);
  }, [selectedSeason, setFieldPartitions, setCropRotations]);

  // ---------------------------------------------------------------------------
  // Split a specific partition further
  // ---------------------------------------------------------------------------
  const handleSplitPartition = useCallback((fieldId: string, partitionId: string) => {
    setSplitFieldId(fieldId);
    setSplitPartitionId(partitionId);
    setSplitResult(null);
    setSelectedFieldId(null);
  }, []);

  const splitField = splitFieldId ? allFields.find((f) => f.id === splitFieldId) ?? null : null;
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

  // ---------------------------------------------------------------------------
  // Add season
  // ---------------------------------------------------------------------------
  const handleAddSeason = useCallback(() => {
    const lastSeason = seasons[seasons.length - 1];
    const newSeason = nextSeason(lastSeason);
    if (seasons.includes(newSeason)) return;
    setAddSeasonDialog({ newSeason, prevSeason: lastSeason });
  }, [seasons]);

  const handleAddSeasonConfirm = useCallback((mode: 'copy' | 'fresh') => {
    if (!addSeasonDialog) return;
    const { newSeason: ns, prevSeason: ps } = addSeasonDialog;

    setSeasons((prev) => [...prev, ns]);
    setSeasonPlanStatus(ns, 'draft');

    if (mode === 'copy') {
      // Copy partitions from previous season
      const prevPartitions = fieldPartitions.filter((p) => p.season === ps);
      const newPartitions = prevPartitions.map((p) => ({
        ...p,
        id: p.id.replace(ps.replace('/', ''), ns.replace('/', '')),
        season: ns,
      }));
      setFieldPartitions((prev) => [...prev, ...newPartitions]);

      // Copy crop rotations from previous season (reset to planned)
      const prevEntries = cropRotations.filter((e) => e.season === ps);
      const newEntries = prevEntries.map((e) => ({
        ...e,
        id: e.id.replace(ps.replace('/', ''), ns.replace('/', '')),
        season: ns,
        status: 'planned' as const,
        sowing_date: undefined,
        harvest_date: undefined,
        yield_dt_ha: undefined,
        partition_id: e.partition_id
          ? e.partition_id.replace(ps.replace('/', ''), ns.replace('/', ''))
          : undefined,
      }));
      setCropRotations((prev) => [...prev, ...newEntries]);
    }
    // mode === 'fresh': no partitions or entries — clean slate

    setSelectedSeason(ns);
    setAddSeasonDialog(null);
  }, [addSeasonDialog, fieldPartitions, cropRotations, setFieldPartitions, setCropRotations, setSeasonPlanStatus]);

  // ---------------------------------------------------------------------------
  // Export handlers
  // ---------------------------------------------------------------------------
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExportExcel = useCallback(async () => {
    try {
      setExportError(null);
      const entries = seasonEntries.filter((e) => e.entry != null).map((e) => ({
        fieldName: e.field.name,
        areaHa: e.field.area_ha,
        crop: e.entry!.crop,
        variety: e.entry!.variety ?? '',
        sowingDate: e.entry!.sowing_date ?? '',
        notes: e.entry!.notes ?? '',
      }));

      const meta = {
        farmName: 'Meteotrack Farm',
        season: selectedSeason,
        year: new Date().getFullYear(),
        exportDate: new Date().toLocaleDateString('pl-PL'),
      };

      const { exportToExcel } = await import('./_lib/export-sowing-plan');
      await exportToExcel(entries, meta);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Excel export failed:', err);
      setExportError(msg);
    }
  }, [seasonEntries, selectedSeason]);

  const handleExportPdf = useCallback(async () => {
    try {
      setExportError(null);
      const entries = seasonEntries.filter((e) => e.entry != null).map((e) => ({
        fieldName: e.field.name,
        areaHa: e.field.area_ha,
        crop: e.entry!.crop,
        variety: e.entry!.variety ?? '',
        sowingDate: e.entry!.sowing_date ?? '',
        notes: e.entry!.notes ?? '',
      }));

      const meta = {
        farmName: 'Meteotrack Farm',
        season: selectedSeason,
        year: new Date().getFullYear(),
        exportDate: new Date().toLocaleDateString('pl-PL'),
      };

      const { exportToPdf } = await import('./_lib/export-sowing-plan');
      await exportToPdf(entries, meta);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('PDF export failed:', err);
      setExportError(msg);
    }
  }, [seasonEntries, selectedSeason]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6 animate-fade-in-up">
      <SowingHeader
        seasons={seasons}
        currentSeason={currentSeason}
        selectedSeason={selectedSeason}
        onSeasonChange={setSelectedSeason}
        cropFilter={cropFilter}
        onCropFilterChange={setCropFilter}
        uniqueCrops={uniqueCrops}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onAddSeason={handleAddSeason}
      />

      {exportError && (
        <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between">
          <p className="font-body text-sm text-red-700">Blad eksportu: {exportError}</p>
          <button onClick={() => setExportError(null)} className="text-red-400 hover:text-red-600 ml-2">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}

      <SowingPlanStatusBar
        season={selectedSeason}
        status={planStatus}
        onStatusChange={handlePlanStatusChange}
        onRevertToDraft={handleRevertToDraft}
        hasAnyEntries={hasAnyEntries}
        hasAnySown={hasAnySown}
      />

      <SowingSummaryCards
        total={stats.total}
        withEntry={stats.withEntry}
        withoutEntry={stats.withoutEntry}
        groupCount={Object.keys(stats.byGroup).length}
        totalAreaHa={stats.totalAreaHa}
        areaWithPlanHa={stats.areaWithPlanHa}
      />

      {viewMode === 'table' && (
        <>
          <SowingTable
            filtered={filtered}
            selectedSeason={selectedSeason}
            allEntries={cropRotations}
            onSaveEntry={handleSaveEntry}
            onDeleteEntry={handleDeleteEntry}
            warningsMap={warningsMap}
            isEditable={isEditable}
            planStatus={planStatus}
            onMergePartitions={handleMergePartitions}
            onResplit={handleResplit}
            onSplitField={handleStartSplit}
          />
          <SowingGroupBreakdown
            selectedSeason={selectedSeason}
            byGroup={stats.byGroup}
            byStatus={stats.byStatus}
          />
        </>
      )}

      {viewMode === 'map' && (
        <div className="relative rounded-lg overflow-hidden border border-soil-200" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          <SowingPlanMap
            fields={allFields}
            cropRotations={cropRotations}
            fieldPartitions={fieldPartitions}
            selectedSeason={selectedSeason}
            selectedFieldId={selectedFieldId}
            onFieldClick={(id) => setSelectedFieldId(id)}
          />
          <SowingMapSidePanel
            field={selectedFieldId ? allFields.find((f) => f.id === selectedFieldId) ?? null : null}
            season={selectedSeason}
            cropRotations={cropRotations}
            fieldPartitions={fieldPartitions}
            isEditable={isEditable}
            onSaveEntry={handleSaveEntry}
            onDeleteEntry={handleDeleteEntry}
            onClose={() => setSelectedFieldId(null)}
            onSplitField={handleStartSplit}
            onMergePartitions={handleMergePartitions}
            onResplit={handleResplit}
            onSplitPartition={handleSplitPartition}
          />
        </div>
      )}

      {/* Field split overlay */}
      {splitFieldId && splitField && (() => {
        const splitBoundary = splitPartitionId
          ? fieldPartitions.find((p) => p.id === splitPartitionId)?.boundary ?? splitField.boundary
          : splitField.boundary;
        const splitName = splitPartitionId
          ? fieldPartitions.find((p) => p.id === splitPartitionId)?.displayName ?? splitField.name
          : splitField.name;
        return (
        <Card className="border border-soil-200">
          {!splitResult ? (
            splitBoundary ? (
              mapboxToken ? (
                <FieldSplitEditor
                  accessToken={mapboxToken}
                  fieldBoundary={splitBoundary}
                  fieldName={splitName}
                  onSplitComplete={handleSplitComplete}
                  onCancel={handleSplitCancel}
                />
              ) : (
                <SimpleFieldSplitEditor
                  fieldBoundary={splitBoundary}
                  fieldName={splitName}
                  fieldAreaHa={splitPartitionId
                    ? fieldPartitions.find((p) => p.id === splitPartitionId)?.areaHectares ?? splitField.area_ha
                    : splitField.area_ha}
                  onSplitComplete={handleSplitComplete}
                  onCancel={handleSplitCancel}
                />
              )
            ) : (
              <div className="p-4 text-center">
                <p className="text-sm text-soil-500 font-body">To pole nie ma zdefiniowanych granic. Nie mozna podzielic.</p>
                <button type="button" onClick={handleSplitCancel} className="mt-3 px-4 py-2 text-sm font-body text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50">
                  Zamknij
                </button>
              </div>
            )
          ) : (
            <SplitPreviewPanel
              field={splitField}
              season={selectedSeason}
              polygons={splitResult.polygons}
              areas={splitResult.areas}
              onConfirm={handleSplitConfirm}
              onCancel={handleSplitCancel}
            />
          )}
        </Card>
        );
      })()}

      {viewMode === 'timeline' && (
        <SowingTimeline
          fields={allFields}
          rotations={cropRotations}
          currentSeason={currentSeason}
          selectedSeason={selectedSeason}
        />
      )}

      <SowingSeasonComparison
        fields={allFields}
        rotations={cropRotations}
        selectedSeason={selectedSeason}
      />

      {/* Add season dialog */}
      {addSeasonDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6 animate-fade-in-up">
            <h3 className="font-display text-lg text-soil-900 mb-2">
              Nowy sezon {addSeasonDialog.newSeason}
            </h3>
            <p className="text-sm font-body text-soil-500 mb-5">
              Jak chcesz zainicjowac nowy sezon?
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleAddSeasonConfirm('copy')}
                className="w-full px-4 py-3 border border-field-200 rounded-lg text-left hover:bg-field-50 transition-colors group"
              >
                <p className="font-body font-semibold text-soil-900 text-sm group-hover:text-field-700">
                  Kopiuj strukturę z {addSeasonDialog.prevSeason}
                </p>
                <p className="font-body text-xs text-soil-500 mt-0.5">
                  Pola podzielone, uprawy i odmiany — wszystko ze statusem &quot;Planowany&quot;
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleAddSeasonConfirm('fresh')}
                className="w-full px-4 py-3 border border-soil-200 rounded-lg text-left hover:bg-soil-50 transition-colors group"
              >
                <p className="font-body font-semibold text-soil-900 text-sm group-hover:text-field-700">
                  Zacznij od nowa
                </p>
                <p className="font-body text-xs text-soil-500 mt-0.5">
                  Pola pierwotne (niepodzielone), bez upraw — czysta kartka
                </p>
              </button>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setAddSeasonDialog(null)}
                className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors"
              >
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
