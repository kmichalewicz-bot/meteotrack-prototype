'use client';

import { ViewToggle, type ViewMode } from '@/components/ui/view-toggle';

// ---------------------------------------------------------------------------
// Lucide-style icons
// ---------------------------------------------------------------------------

function FileSpreadsheetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <path d="M8 13h2" />
      <path d="M8 17h2" />
      <path d="M14 13h2" />
      <path d="M14 17h2" />
    </svg>
  );
}

function FileTextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}

interface SowingHeaderProps {
  seasons: string[];
  currentSeason: string;
  selectedSeason: string;
  onSeasonChange: (season: string) => void;
  cropFilter: string;
  onCropFilterChange: (crop: string) => void;
  uniqueCrops: string[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onAddSeason?: () => void;
}

export function SowingHeader({
  seasons,
  currentSeason,
  selectedSeason,
  onSeasonChange,
  cropFilter,
  onCropFilterChange,
  uniqueCrops,
  viewMode,
  onViewModeChange,
  onExportExcel,
  onExportPdf,
  onAddSeason,
}: SowingHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl text-soil-900">Plan zasiewow</h1>
        <p className="text-sm text-soil-500 font-body mt-0.5">
          Przeglad upraw na wszystkich polach w wybranym sezonie
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ViewToggle value={viewMode} onChange={onViewModeChange} />

        <select
          value={selectedSeason}
          onChange={(e) => onSeasonChange(e.target.value)}
          className="px-3 py-2 rounded-input border border-soil-200 bg-white text-soil-900 font-mono text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
        >
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}{s === currentSeason ? ' (biezacy)' : ''}
            </option>
          ))}
        </select>

        {onAddSeason && (
          <button
            type="button"
            onClick={onAddSeason}
            title="Dodaj kolejny sezon"
            className="flex items-center justify-center w-9 h-9 rounded-input border border-dashed border-field-300 text-field-600 hover:bg-field-50 hover:border-field-500 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
            </svg>
          </button>
        )}

        <select
          value={cropFilter}
          onChange={(e) => onCropFilterChange(e.target.value)}
          className="px-3 py-2 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
        >
          <option value="all">Wszystkie uprawy</option>
          {uniqueCrops.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {onExportExcel && (
          <button
            type="button"
            onClick={onExportExcel}
            title="Eksportuj do Excel"
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-body font-medium text-field-700 border border-field-200 rounded-input hover:bg-field-50 transition-colors"
          >
            <FileSpreadsheetIcon />
            <span className="hidden sm:inline">Excel</span>
          </button>
        )}

        {onExportPdf && (
          <button
            type="button"
            onClick={onExportPdf}
            title="Eksportuj do PDF"
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-body font-medium text-harvest-700 border border-harvest-200 rounded-input hover:bg-harvest-50 transition-colors"
          >
            <FileTextIcon />
            <span className="hidden sm:inline">PDF</span>
          </button>
        )}
      </div>
    </div>
  );
}
