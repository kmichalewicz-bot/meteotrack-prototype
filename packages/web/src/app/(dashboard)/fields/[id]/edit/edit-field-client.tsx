'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMockData } from '@/lib/mock-data-context';
import { FieldBoundaryEditor } from '@/components/map/FieldBoundaryEditor';
import { CROP_CATALOG } from '@/lib/mock-data/crop-catalog';
import { getCurrentSeason, nextSeason, getFieldRotationHistory, checkRotationWarnings } from '@/lib/mock-data/crop-rotation-utils';
import type { CropRotationStatus, CropGroup } from '@/lib/mock-data/types';
import { callUpdateFieldBoundary, callUpdateFieldDetails, callDeleteField, callGetFieldDetail, type FieldDetailResult } from '@/lib/firebase-callable';
import Link from 'next/link';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

const soilCategories = [
  'Glina lekka',
  'Glina srednia',
  'Glina ciezka',
  'Piasek gliniasty',
  'Piasek luzny',
  'Czarnoziem',
  'Torf',
  'Less',
  'Redzina',
];

const colorSwatches = [
  '#D4A76A',
  '#7BAE7F',
  '#E8B960',
  '#C7956D',
  '#9DC183',
  '#6B9E6B',
  '#8B7355',
  '#A0C4A0',
];

const inputClasses =
  'w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors';

const labelClasses = 'text-sm font-medium text-soil-700 font-body mb-1.5 block';

const rotationStatusOptions: { value: CropRotationStatus; label: string }[] = [
  { value: 'planned', label: 'Planowany' },
  { value: 'sown', label: 'Zasiany' },
  { value: 'growing', label: 'Rosnie' },
  { value: 'harvested', label: 'Zebrany' },
  { value: 'failed', label: 'Nieudany' },
];

interface RotationFormEntry {
  season: string;
  crop: string;
  variety: string;
  cropGroup: CropGroup;
  status: CropRotationStatus;
  sowingDate: string;
  harvestDate: string;
  yieldDtHa: string;
}

export function EditFieldClient({ id }: { id: string }) {
  const router = useRouter();
  const { farm, cropRotations, refreshData } = useMockData();

  const [fieldDetail, setFieldDetail] = useState<FieldDetailResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [areaHa, setAreaHa] = useState('');
  const [soilType, setSoilType] = useState('');
  const [color, setColor] = useState('#D4A76A');
  const [boundary, setBoundary] = useState<GeoJSON.Polygon | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Rotation entries for current + next season
  const [rotationEntries, setRotationEntries] = useState<RotationFormEntry[]>([]);

  const currentSeason = useMemo(() => getCurrentSeason(), []);
  const nextSeasonStr = useMemo(() => nextSeason(currentSeason), [currentSeason]);

  // Fetch field details
  useEffect(() => {
    let isMounted = true;

    async function fetchFieldDetail() {
      try {
        setIsLoading(true);
        setError(null);
        const result = await callGetFieldDetail({ fieldId: id });

        if (!isMounted) return;
        setFieldDetail(result.data.field);
      } catch (err) {
        if (!isMounted) return;
        console.error('Error fetching field detail:', err);
        setError('Nie udało się pobrać szczegółów pola');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchFieldDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Map fieldDetail to field format
  const field = useMemo(() => {
    if (!fieldDetail) return null;
    return {
      id: fieldDetail.id,
      name: fieldDetail.name,
      area_ha: fieldDetail.areaHectares,
      crop: fieldDetail.currentCropName || '',
      crop_variety: fieldDetail.currentCropVariety || '',
      previous_crop: fieldDetail.previousCropName || '',
      soil_type: fieldDetail.soilCategory || '',
      color: fieldDetail.displayColor,
      farm_id: fieldDetail.farmId,
      boundary: fieldDetail.boundary,
    };
  }, [fieldDetail]);

  useEffect(() => {
    if (field) {
      setName(field.name);
      setAreaHa(field.area_ha.toFixed(2));
      setSoilType(field.soil_type);
      setColor(field.color);
      setBoundary((field.boundary as unknown as GeoJSON.Polygon) ?? null);

      // Initialize rotation entries from mock data
      const history = getFieldRotationHistory(cropRotations, field.id);
      const currentEntry = history.find((e) => e.season === currentSeason);
      const nextEntry = history.find((e) => e.season === nextSeasonStr);

      const entries: RotationFormEntry[] = [];
      if (currentEntry) {
        entries.push({
          season: currentEntry.season,
          crop: currentEntry.crop,
          variety: currentEntry.variety,
          cropGroup: currentEntry.cropGroup,
          status: currentEntry.status,
          sowingDate: currentEntry.sowing_date ?? '',
          harvestDate: currentEntry.harvest_date ?? '',
          yieldDtHa: currentEntry.yield_dt_ha != null ? String(currentEntry.yield_dt_ha) : '',
        });
      } else {
        entries.push({
          season: currentSeason,
          crop: field.crop,
          variety: field.crop_variety,
          cropGroup: CROP_CATALOG.find((c) => c.name === field.crop)?.group ?? 'cereals',
          status: 'growing',
          sowingDate: '',
          harvestDate: '',
          yieldDtHa: '',
        });
      }
      if (nextEntry) {
        entries.push({
          season: nextEntry.season,
          crop: nextEntry.crop,
          variety: nextEntry.variety,
          cropGroup: nextEntry.cropGroup,
          status: nextEntry.status,
          sowingDate: nextEntry.sowing_date ?? '',
          harvestDate: nextEntry.harvest_date ?? '',
          yieldDtHa: nextEntry.yield_dt_ha != null ? String(nextEntry.yield_dt_ha) : '',
        });
      }
      setRotationEntries(entries);
    }
  }, [field, cropRotations, currentSeason, nextSeasonStr]);

  const handleBoundaryChange = useCallback((polygon: GeoJSON.Polygon | null) => {
    setBoundary(polygon);
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-field-200 border-t-field-600 rounded-full animate-spin"></div>
          <p className="text-sm text-soil-500 font-body">Ładowanie szczegółów pola...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !field) {
    return (
      <div className="text-center py-20 animate-fade-in-up">
        <h2 className="font-display text-2xl text-soil-900 mb-2">Pole nie znalezione</h2>
        <p className="text-sm text-soil-500 font-body mb-4">
          {error || 'Nie znaleziono pola o podanym identyfikatorze.'}
        </p>
        <Link href="/fields" className="text-field-700 font-body underline hover:text-field-800 transition-colors">
          Wrocz do listy pol
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setIsSaving(true);

    try {
      // Update field details (name, color, soil type)
      await callUpdateFieldDetails({
        fieldId: id,
        name: name !== field?.name ? name : undefined,
        displayColor: color !== field?.color ? color : undefined,
        soilCategory: soilType !== field?.soil_type ? (soilType || null) : undefined,
      });

      // If boundary was edited, save it
      if (boundary) {
        const coords = boundary.coordinates;
        // Compute simple centroid from first ring
        const ring = coords[0];
        const avgLat = ring.reduce((s, c) => s + c[1], 0) / ring.length;
        const avgLng = ring.reduce((s, c) => s + c[0], 0) / ring.length;

        await callUpdateFieldBoundary({
          fieldId: id,
          boundary: { type: 'Polygon', coordinates: coords },
          source: 'manual_draw',
          areaHectares: parseFloat(areaHa) || field!.area_ha,
          centroid: { latitude: avgLat, longitude: avgLng },
          reason: 'Granice zaktualizowane z edytora',
        });
      }

      refreshData();
      router.push(`/fields/${id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udalo sie zapisac zmian';
      setSaveError(message);
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await callDeleteField({ fieldId: id });
      refreshData();
      router.push('/fields');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udalo sie usunac pola';
      setSaveError(message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/fields/${id}`}
          className="text-soil-400 hover:text-soil-600 transition-colors"
          aria-label="Wrocz do pola"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
        <div>
          <h2 className="font-display text-2xl text-soil-900">
            Edytuj pole: {field.name}
          </h2>
          <p className="text-sm text-soil-500 font-body mt-0.5">
            Zmien dane pola i zapisz
          </p>
        </div>
      </div>

      {/* Boundary editor */}
      {MAPBOX_TOKEN && (
        <Card>
          <div className="space-y-3">
            <h3 className="font-display text-lg text-soil-900">Granice pola</h3>
            <p className="text-xs text-soil-400 font-body">
              Narysuj lub edytuj granice pola na mapie. Kliknij wierzcholki, aby je przesunac.
            </p>
            <FieldBoundaryEditor
              accessToken={MAPBOX_TOKEN}
              value={boundary}
              onChange={handleBoundaryChange}
              center={[farm.location.lng, farm.location.lat]}
            />
          </div>
        </Card>
      )}

      {/* Crop rotation editor */}
      <Card>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg text-soil-900">Plan zasiewow</h3>
            {rotationEntries.length < 2 && (
              <button
                type="button"
                onClick={() => {
                  const lastSeason = rotationEntries.length > 0 ? rotationEntries[rotationEntries.length - 1].season : currentSeason;
                  const newSeason = lastSeason === currentSeason ? nextSeasonStr : nextSeason(lastSeason);
                  setRotationEntries((prev) => [
                    ...prev,
                    { season: newSeason, crop: '', variety: '', cropGroup: 'cereals', status: 'planned', sowingDate: '', harvestDate: '', yieldDtHa: '' },
                  ]);
                }}
                className="text-sm font-body text-field-700 hover:text-field-800 transition-colors flex items-center gap-1"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                Dodaj sezon
              </button>
            )}
          </div>

          {rotationEntries.map((entry, idx) => {
            const catalogEntry = CROP_CATALOG.find((c) => c.name === entry.crop);
            const warnings = catalogEntry
              ? checkRotationWarnings(cropRotations, id, catalogEntry)
              : [];
            const isCurrent = entry.season === currentSeason;

            return (
              <div
                key={entry.season}
                className={`p-4 rounded-lg border-2 space-y-3 ${
                  isCurrent ? 'border-field-400 bg-field-50/50' : 'border-soil-200 bg-soil-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-semibold text-soil-800">{entry.season}</span>
                    {isCurrent && <Badge variant="success" size="sm">Biezacy</Badge>}
                  </div>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setRotationEntries((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-soil-400 hover:text-red-500 transition-colors"
                    >
                      Usun
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Crop dropdown */}
                  <div>
                    <label className={labelClasses}>Uprawa</label>
                    <select
                      value={entry.crop}
                      onChange={(e) => {
                        const cropName = e.target.value;
                        const cat = CROP_CATALOG.find((c) => c.name === cropName);
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, crop: cropName, cropGroup: cat?.group ?? 'cereals' } : r
                        ));
                      }}
                      required
                      className={inputClasses}
                    >
                      <option value="" disabled>Wybierz uprawe</option>
                      {CROP_CATALOG.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Variety */}
                  <div>
                    <label className={labelClasses}>Odmiana</label>
                    <input
                      type="text"
                      value={entry.variety}
                      onChange={(e) =>
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, variety: e.target.value } : r
                        ))
                      }
                      placeholder="np. Artist"
                      className={inputClasses}
                    />
                  </div>

                  {/* Status */}
                  <div>
                    <label className={labelClasses}>Status</label>
                    <select
                      value={entry.status}
                      onChange={(e) =>
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, status: e.target.value as CropRotationStatus } : r
                        ))
                      }
                      className={inputClasses}
                    >
                      {rotationStatusOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Yield */}
                  <div>
                    <label className={labelClasses}>Plon (dt/ha)</label>
                    <input
                      type="number"
                      value={entry.yieldDtHa}
                      onChange={(e) =>
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, yieldDtHa: e.target.value } : r
                        ))
                      }
                      placeholder="—"
                      min="0"
                      step="0.1"
                      className={`${inputClasses} font-mono`}
                    />
                  </div>

                  {/* Sowing date */}
                  <div>
                    <label className={labelClasses}>Data siewu</label>
                    <input
                      type="date"
                      value={entry.sowingDate}
                      onChange={(e) =>
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, sowingDate: e.target.value } : r
                        ))
                      }
                      className={`${inputClasses} font-mono`}
                    />
                  </div>

                  {/* Harvest date */}
                  <div>
                    <label className={labelClasses}>Data zbiorow</label>
                    <input
                      type="date"
                      value={entry.harvestDate}
                      onChange={(e) =>
                        setRotationEntries((prev) => prev.map((r, i) =>
                          i === idx ? { ...r, harvestDate: e.target.value } : r
                        ))
                      }
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                </div>

                {/* Rotation warnings */}
                {warnings.length > 0 && (
                  <div className="flex items-start gap-2 p-2 bg-harvest-50 border border-harvest-200 rounded-lg">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-600 shrink-0 mt-0.5">
                      <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                    </svg>
                    <div className="space-y-0.5">
                      {warnings.map((w, wi) => (
                        <p key={wi} className="text-xs font-body text-soil-700">{w}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <div className="space-y-5">
            {/* Name */}
            <div>
              <label htmlFor="field-name" className={labelClasses}>
                Nazwa pola
              </label>
              <input
                id="field-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="np. Pole polnocne"
                required
                className={inputClasses}
              />
            </div>

            {/* Area */}
            <div>
              <label htmlFor="field-area" className={labelClasses}>
                Powierzchnia (ha)
              </label>
              <input
                id="field-area"
                type="number"
                value={areaHa}
                onChange={(e) => setAreaHa(e.target.value)}
                placeholder="np. 12.5"
                min="0.01"
                step="0.01"
                required
                className={`${inputClasses} font-mono`}
              />
            </div>

            {/* Soil type */}
            <div>
              <label htmlFor="field-soil" className={labelClasses}>
                Typ gleby
              </label>
              <select
                id="field-soil"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                required
                className={inputClasses}
              >
                <option value="" disabled>
                  Wybierz typ gleby
                </option>
                {soilCategories.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Color */}
            <div>
              <span className={labelClasses}>Kolor pola na mapie</span>
              <div className="flex items-center gap-2 mt-1">
                {colorSwatches.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      color === c
                        ? 'border-field-700 scale-110 shadow-md'
                        : 'border-soil-200 hover:border-soil-300'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Kolor ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Error */}
        {saveError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-card font-body text-sm">
            {saveError}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Zapisywanie...' : 'Zapisz zmiany'}
          </button>
          <Link
            href={`/fields/${id}`}
            className="px-6 py-2.5 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
          >
            Anuluj
          </Link>
        </div>
      </form>

      {/* Delete section */}
      <div className="pt-4 border-t border-soil-100">
        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-red-600 hover:text-red-700 text-sm font-body font-medium transition-colors"
          >
            Usun pole
          </button>
        ) : (
          <Card className="border border-red-200 bg-red-50">
            <p className="text-sm text-soil-700 font-body mb-3">
              Czy na pewno chcesz usunac to pole? Ta operacja jest nieodwracalna.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-button transition-colors font-body disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Usuwanie...' : 'Tak, usun'}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
              >
                Anuluj
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
