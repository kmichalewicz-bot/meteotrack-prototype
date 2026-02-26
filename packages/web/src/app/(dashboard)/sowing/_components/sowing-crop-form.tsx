'use client';

import { useState, useMemo, useEffect } from 'react';
import { CROP_CATALOG } from '@/lib/mock-data/crop-catalog';
import { checkRotationWarningsEnhanced } from '@/lib/mock-data/rotation-rules';
import { getRecommendedVarieties } from '@/lib/mock-data/cobor-recommendations';
import { suggestNextCrop, detectRotationPattern } from '@/lib/mock-data/rotation-templates';
import { useMockData } from '@/lib/mock-data-context';
import type { CropRotationEntry, CropRotationStatus, CropGroup, CoborVariety } from '@/lib/mock-data/types';

const inputClasses =
  'w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors';

const labelClasses = 'text-sm font-medium text-soil-700 font-body mb-1.5 block';

const statusOptions: { value: CropRotationStatus; label: string }[] = [
  { value: 'planned', label: 'Planowany' },
  { value: 'sown', label: 'Zasiany' },
  { value: 'growing', label: 'Rosnie' },
  { value: 'harvested', label: 'Zebrany' },
  { value: 'failed', label: 'Nieudany' },
];

const TRAIT_LABELS: Record<string, string> = {
  yieldPotential: 'Plon',
  winterHardiness: 'Mrozoodpornosc',
  diseaseResistance: 'Odpornosc na choroby',
  lodgingResistance: 'Odpornosc na wyleganie',
  proteinContent: 'Zawartosc bialka',
};

function StarRating({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="inline-flex items-center gap-px" aria-label={`${value}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <svg
          key={i}
          width="10"
          height="10"
          viewBox="0 0 20 20"
          fill={i < value ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.5"
          className={i < value ? 'text-harvest-500' : 'text-soil-300'}
        >
          <path d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.49L10 14.26 5.06 16.7l.94-5.49-4-3.9 5.53-.8L10 1.5z" />
        </svg>
      ))}
    </span>
  );
}

export interface SowingCropFormProps {
  fieldId: string;
  farmId: string;
  areaHa: number;
  entry: CropRotationEntry | undefined;
  season: string;
  allEntries: CropRotationEntry[];
  onSave: (entry: CropRotationEntry) => void;
  onCancel: () => void;
}

export function SowingCropForm({
  fieldId,
  farmId,
  areaHa,
  entry,
  season,
  allEntries,
  onSave,
  onCancel,
}: SowingCropFormProps) {
  const { farms } = useMockData();

  const [crop, setCrop] = useState(entry?.crop ?? '');
  const [variety, setVariety] = useState(entry?.variety ?? '');
  const [status, setStatus] = useState<CropRotationStatus>(entry?.status ?? 'planned');
  const [sowingDate, setSowingDate] = useState(entry?.sowing_date ?? '');
  const [highlightedVariety, setHighlightedVariety] = useState<CoborVariety | null>(null);

  const catalogEntry = useMemo(
    () => CROP_CATALOG.find((c) => c.name === crop),
    [crop],
  );

  const cropGroup: CropGroup = catalogEntry?.group ?? 'cereals';

  const voivodeship = useMemo(() => {
    const farm = farms.find((f) => f.id === farmId);
    return farm?.location.voivodeship ?? '';
  }, [farms, farmId]);

  const recommendedVarieties = useMemo(() => {
    if (!crop || !voivodeship) return [];
    return getRecommendedVarieties(crop, voivodeship);
  }, [crop, voivodeship]);

  const warnings = useMemo(() => {
    if (!catalogEntry) return [];
    return checkRotationWarningsEnhanced(allEntries, fieldId, catalogEntry, season);
  }, [allEntries, fieldId, catalogEntry, season]);

  // Rotation pattern detection (only considers seasons before current)
  const rotationSuggestion = useMemo(
    () => suggestNextCrop(allEntries, fieldId, season),
    [allEntries, fieldId, season],
  );
  const rotationMatches = useMemo(
    () => detectRotationPattern(allEntries, fieldId, season),
    [allEntries, fieldId, season],
  );

  // Auto-apply rotation suggestion when form opens with no crop
  useEffect(() => {
    if (!entry?.crop && rotationSuggestion && !crop) {
      setCrop(rotationSuggestion.crop);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotationSuggestion]);

  const handleSave = () => {
    if (!crop) return;
    const seasonShort = season.replace('/', '');
    const id = entry?.id ?? `cr-${fieldId}-${seasonShort}`;

    onSave({
      id,
      field_id: fieldId,
      season,
      seasonType: 'main',
      crop,
      variety,
      cropGroup,
      status,
      sowing_date: sowingDate || undefined,
      harvest_date: entry?.harvest_date,
      yield_dt_ha: entry?.yield_dt_ha,
      notes: entry?.notes,
    });
  };

  const handleVarietyChipClick = (v: CoborVariety) => {
    setVariety(v.name);
    setHighlightedVariety((prev) => (prev?.name === v.name ? null : v));
  };

  return (
    <>
      {/* Rotation pattern suggestion — no crop selected yet */}
      {rotationSuggestion && !crop && (
        <div className="mb-3 p-3 bg-field-50/80 border border-field-200 rounded-card">
          <p className="text-xs font-semibold text-field-800 font-body mb-1.5 flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-field-600 shrink-0">
              <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0118.8-4.3M22 12.5a10 10 0 01-18.8 4.2" />
            </svg>
            Sugerowany plodozmian
          </p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {rotationSuggestion.template.cycle.map((c, i) => {
              const isSuggested = c === rotationSuggestion.crop;
              return (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <span className="text-soil-300 text-xs">&rarr;</span>}
                  <span
                    className={`text-xs font-body px-1.5 py-0.5 rounded ${
                      isSuggested
                        ? 'bg-field-600 text-white font-semibold'
                        : 'bg-white text-soil-600 border border-soil-200'
                    }`}
                  >
                    {c}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Rotation — crop matches suggestion */}
      {rotationMatches.length > 0 && crop && crop === rotationSuggestion?.crop && (
        <div className="mb-3 px-3 py-2 bg-field-50/60 border border-field-100 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-field-500 shrink-0">
              <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0118.8-4.3M22 12.5a10 10 0 01-18.8 4.2" />
            </svg>
            <p className="text-xs text-field-700 font-body">Zgodne z plodozmianem</p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {rotationSuggestion!.template.cycle.map((c, i) => {
              const isCurrent = c === crop;
              return (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <span className="text-soil-300 text-xs">&rarr;</span>}
                  <span
                    className={`text-xs font-body px-1.5 py-0.5 rounded ${
                      isCurrent
                        ? 'bg-field-600 text-white font-semibold'
                        : 'bg-white text-soil-600 border border-soil-200'
                    }`}
                  >
                    {c}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Rotation — crop differs from suggestion */}
      {rotationSuggestion && crop && crop !== rotationSuggestion.crop && crop !== '' && (
        <div className="mb-3 px-3 py-2 bg-harvest-50/60 border border-harvest-100 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-harvest-500 shrink-0">
              <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0118.8-4.3M22 12.5a10 10 0 01-18.8 4.2" />
            </svg>
            <p className="text-xs text-soil-600 font-body">
              Plodozmian sugeruje: <strong>{rotationSuggestion.crop}</strong>
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {rotationSuggestion.template.cycle.map((c, i) => {
              const isSuggested = c === rotationSuggestion.crop;
              return (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <span className="text-soil-300 text-xs">&rarr;</span>}
                  <span
                    className={`text-xs font-body px-1.5 py-0.5 rounded ${
                      isSuggested
                        ? 'bg-harvest-500 text-white font-semibold'
                        : 'bg-white text-soil-600 border border-soil-200'
                    }`}
                  >
                    {c}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Crop */}
        <div>
          <label className={labelClasses}>Uprawa</label>
          <select
            value={crop}
            onChange={(e) => {
              setCrop(e.target.value);
              setVariety('');
              setHighlightedVariety(null);
            }}
            className={inputClasses}
          >
            <option value="" disabled>Wybierz uprawe</option>
            {CROP_CATALOG.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          {catalogEntry?.isWinter && (
            <p className="text-xs text-soil-400 font-body mt-1">
              Siew ozimy: wrzesien-pazdziernik
            </p>
          )}
        </div>

        {/* Variety */}
        <div>
          <label className={labelClasses}>Odmiana</label>
          <input
            type="text"
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            placeholder={recommendedVarieties.length > 0 ? `np. ${recommendedVarieties[0].name}` : 'Wpisz odmiane'}
            className={inputClasses}
          />
        </div>

        {/* Status */}
        <div>
          <label className={labelClasses}>Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CropRotationStatus)}
            className={inputClasses}
          >
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Sowing date */}
        <div>
          <label className={labelClasses}>Data siewu</label>
          <input
            type="date"
            value={sowingDate}
            onChange={(e) => setSowingDate(e.target.value)}
            className={`${inputClasses} font-mono`}
          />
        </div>

        {/* Group (read-only) */}
        <div>
          <label className={labelClasses}>Grupa</label>
          <div className="px-3 py-2.5 rounded-input border border-soil-100 bg-soil-50 text-soil-500 font-body text-sm">
            {cropGroup}
          </div>
        </div>

        {/* Field area (read-only) */}
        <div>
          <label className={labelClasses}>Powierzchnia</label>
          <div className="px-3 py-2.5 rounded-input border border-soil-100 bg-soil-50 text-soil-500 font-mono text-sm">
            {areaHa.toFixed(1)} ha
          </div>
        </div>
      </div>

      {/* COBORU Recommendations Section */}
      {crop && voivodeship && (
        <div className="mt-3 p-3 bg-field-50/60 border border-field-200 rounded-card">
          <p className="text-xs font-semibold text-field-800 font-body mb-2 flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-600 shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
            </svg>
            Rekomendacje COBORU (woj. {voivodeship})
          </p>

          {recommendedVarieties.length > 0 ? (
            <>
              {/* Variety chips */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {recommendedVarieties.map((v) => {
                  const isSelected = variety === v.name;
                  const avgRating = Math.round(
                    (v.traits.yieldPotential +
                      (v.traits.winterHardiness ?? 0) +
                      (v.traits.diseaseResistance ?? 0)) /
                    (1 + (v.traits.winterHardiness ? 1 : 0) + (v.traits.diseaseResistance ? 1 : 0))
                  );
                  return (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => handleVarietyChipClick(v)}
                      className={`
                        inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-body font-medium
                        border transition-all cursor-pointer
                        ${isSelected
                          ? 'bg-field-700 text-white border-field-700 shadow-sm'
                          : 'bg-white text-soil-700 border-soil-200 hover:border-field-400 hover:bg-field-50'
                        }
                      `}
                    >
                      {v.name}
                      <span className="inline-flex items-center gap-px ml-0.5">
                        {Array.from({ length: avgRating }, (_, i) => (
                          <svg
                            key={i}
                            width="8"
                            height="8"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className={isSelected ? 'text-harvest-300' : 'text-harvest-500'}
                          >
                            <path d="M10 1.5l2.47 5.01 5.53.8-4 3.9.94 5.49L10 14.26 5.06 16.7l.94-5.49-4-3.9 5.53-.8L10 1.5z" />
                          </svg>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Highlighted variety detail */}
              {highlightedVariety && (
                <div className="mt-2 p-2 bg-white border border-field-100 rounded-lg">
                  <p className="text-xs font-semibold text-soil-800 font-body mb-1.5 flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-field-600">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                    Odmiana {highlightedVariety.name}
                    {highlightedVariety.breeder && (
                      <span className="text-soil-400 font-normal">
                        ({highlightedVariety.breeder})
                      </span>
                    )}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                    {Object.entries(highlightedVariety.traits).map(([key, value]) => {
                      if (value == null) return null;
                      const label = TRAIT_LABELS[key];
                      if (!label) return null;
                      return (
                        <div key={key} className="flex items-center gap-1.5">
                          <span className="text-xs text-soil-500 font-body whitespace-nowrap">
                            {label}:
                          </span>
                          <StarRating value={value as number} />
                        </div>
                      );
                    })}
                  </div>
                  {highlightedVariety.qualityClass && (
                    <p className="text-xs text-soil-400 font-body mt-1">
                      Klasa jakosciowa: {highlightedVariety.qualityClass}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-soil-400 font-body italic">
              Brak rekomendacji COBORU dla tego wojewodztwa
            </p>
          )}
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="mt-3 flex items-start gap-2 p-2.5 bg-harvest-50 border border-harvest-200 rounded-lg">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-600 shrink-0 mt-0.5">
            <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
          </svg>
          <div className="space-y-0.5">
            {warnings.map((w) => (
              <p key={w.rule} className={`text-xs font-body ${w.severity === 'error' ? 'text-red-700 font-semibold' : w.severity === 'info' ? 'text-field-700' : 'text-soil-700'}`}>
                {w.message}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={!crop}
          className="px-5 py-2 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Zapisz
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
        >
          Anuluj
        </button>
      </div>
    </>
  );
}
