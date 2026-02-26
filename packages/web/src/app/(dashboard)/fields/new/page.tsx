'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import * as turf from '@turf/turf';
import { Card } from '@/components/ui/card';
import { FieldBoundaryEditor } from '@/components/map';
import { callCreateField, callListFarms, callParseGmlFile, type ParsedGmlField } from '@/lib/firebase-callable';
import { useMockData } from '@/lib/mock-data-context';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface FieldFormData {
  name: string;
  area: string;
  soilCategory: string;
  color: string;
  currentCrop: string;
  variety: string;
  previousCrop: string;
}

interface FormErrors {
  name?: string;
  area?: string;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const SOIL_CATEGORIES = [
  'Glina lekka',
  'Glina srednia',
  'Glina ciezka',
  'Piasek gliniasty',
  'Piasek luzny',
  'Czarnoziem',
  'Torf',
  'Less',
  'Redzina',
] as const;

const COLOR_SWATCHES = [
  '#D4A76A',
  '#7BAE7F',
  '#E8B960',
  '#C7956D',
  '#9DC183',
  '#6B9E6B',
  '#8B7355',
  '#A0C4A0',
] as const;

const INITIAL_FORM_DATA: FieldFormData = {
  name: '',
  area: '',
  soilCategory: SOIL_CATEGORIES[0],
  color: COLOR_SWATCHES[0],
  currentCrop: '',
  variety: '',
  previousCrop: '',
};

/* ------------------------------------------------------------------ */
/*  Shared input class names                                           */
/* ------------------------------------------------------------------ */

const inputClassName =
  'w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors';

const labelClassName = 'text-sm font-medium text-soil-700 font-body mb-1.5 block';

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

interface RealFarm {
  farmId: string;
  name: string;
}

export default function AddFieldPage() {
  const router = useRouter();
  const { farm, refreshData } = useMockData(); // farm used for default map center

  const [formData, setFormData] = useState<FieldFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const [boundary, setBoundary] = useState<GeoJSON.Polygon | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Real farms from Firestore
  const [realFarms, setRealFarms] = useState<RealFarm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string>('');
  const [isLoadingFarms, setIsLoadingFarms] = useState(true);

  // GML Import mode
  const [importMode, setImportMode] = useState<'manual' | 'import'>('manual');
  const [gmlFile, setGmlFile] = useState<File | null>(null);
  const [parsedFields, setParsedFields] = useState<ParsedGmlField[]>([]);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState<number>(0);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Map center (default to farm location, update when field imported)
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    farm.location.lng,
    farm.location.lat,
  ]);

  // Fetch real farms from Firestore on mount
  useEffect(() => {
    async function loadFarms() {
      try {
        const result = await callListFarms();
        const farms = result.data.farms.map((f) => ({ farmId: f.id, name: f.name }));
        setRealFarms(farms);
        if (farms.length > 0) {
          setSelectedFarmId(farms[0].farmId);
        } else {
          console.log('[AddField] No farms found!'); // DEBUG
        }
      } catch (err) {
        console.error('[AddField] Error loading farms:', err);
        setSubmitError('Nie udalo sie pobrac listy gospodarstw');
      } finally {
        setIsLoadingFarms(false);
      }
    }
    loadFarms();
  }, []);

  /* ---- helpers --------------------------------------------------- */

  const updateField = useCallback(
    <K extends keyof FieldFormData>(key: K, value: FieldFormData[K]) => {
      setFormData((prev) => ({ ...prev, [key]: value }));
      if (key === 'name' || key === 'area') {
        setErrors((prev) => ({ ...prev, [key]: undefined }));
      }
    },
    [],
  );

  const handleBoundaryChange = useCallback((polygon: GeoJSON.Polygon | null) => {
    setBoundary(polygon);
    if (polygon) {
      try {
        const areaM2 = turf.area(turf.polygon(polygon.coordinates));
        const areaHa = Math.round(areaM2 / 100) / 100;
        setFormData((prev) => ({ ...prev, area: areaHa.toFixed(2) }));
        setErrors((prev) => ({ ...prev, area: undefined }));
      } catch {
        // ignore turf errors
      }
    }
  }, []);

  /* ---- GML Import handlers ---------------------------------------- */

  const handleFileSelect = useCallback((file: File | null) => {
    setGmlFile(file);
    setParseError(null);
    setParsedFields([]);
    setSelectedFieldIndex(0);
  }, []);

  const handleUseGmlField = useCallback(
    (index: number, fields: ParsedGmlField[]) => {
      if (!fields[index]) return;

      const field = fields[index];

      // Pre-fill form with GML data
      setFormData((prev) => ({
        ...prev,
        name: field.name,
        area: field.areaHectares.toFixed(2),
        currentCrop: field.cropName || prev.currentCrop,
      }));

      // Set boundary (convert from GeoPolygon to GeoJSON.Polygon)
      setBoundary({
        type: 'Polygon',
        coordinates: field.boundary.coordinates as unknown as number[][][],
      });

      // Center map on imported field
      setMapCenter([field.centroid.longitude, field.centroid.latitude]);

      // Switch to manual mode so user can edit
      setImportMode('manual');

      // Scroll to form
      setTimeout(() => {
        document.getElementById('field-name')?.focus();
      }, 100);
    },
    [], // No dependencies - fields always passed as parameter
  );

  const handleParseGml = useCallback(async () => {
    if (!gmlFile) return;

    setIsParsing(true);
    setParseError(null);

    try {
      const content = await gmlFile.text();
      const result = await callParseGmlFile({
        gmlContent: content,
        filename: gmlFile.name,
      });

      if (result.data.fields.length === 0) {
        setParseError('Nie znaleziono pol w pliku GML');
        return;
      }

      setParsedFields(result.data.fields);

      // If only one field, auto-apply it
      if (result.data.fields.length === 1) {
        handleUseGmlField(0, result.data.fields);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udalo sie przeanalizowac pliku GML';
      setParseError(message);
    } finally {
      setIsParsing(false);
    }
  }, [gmlFile, handleUseGmlField]);

  // Auto-parse GML file when selected
  useEffect(() => {
    if (gmlFile && importMode === 'import') {
      handleParseGml();
    }
  }, [gmlFile, importMode, handleParseGml]);

  const validate = useCallback((): FormErrors => {
    const next: FormErrors = {};
    const trimmedName = formData.name.trim();

    if (!trimmedName) {
      next.name = 'Nazwa pola jest wymagana';
    } else if (trimmedName.length > 60) {
      next.name = 'Nazwa pola moze miec maksymalnie 60 znakow';
    }

    const areaNum = parseFloat(formData.area);
    if (!formData.area.trim()) {
      next.area = 'Powierzchnia jest wymagana';
    } else if (Number.isNaN(areaNum) || areaNum <= 0) {
      next.area = 'Powierzchnia musi byc wieksza niz 0';
    }

    return next;
  }, [formData.name, formData.area]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitError(null);
      if (!selectedFarmId) {
        setSubmitError('Najpierw dodaj gospodarstwo w ustawieniach');
        return;
      }

      const validationErrors = validate();
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      setIsSubmitting(true);

      try {
        await callCreateField({
          farmId: selectedFarmId,
          name: formData.name.trim(),
          displayColor: formData.color,
          areaHectares: parseFloat(formData.area),
          soilCategory: formData.soilCategory,
          boundary: boundary,
          boundarySource: boundary ? 'manual_draw' : null,
        });

        setShowSuccess(true);
        refreshData();
        setTimeout(() => router.push('/fields'), 800);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Nie udalo sie zapisac pola';
        setSubmitError(message);
        setIsSubmitting(false);
      }
    },
    [validate, router, selectedFarmId, formData, boundary, refreshData],
  );

  /* ---- render ---------------------------------------------------- */

  return (
    <div className="space-y-6 animate-fade-in-up max-w-2xl mx-auto">
      {/* Success toast */}
      {showSuccess && (
        <div className="fixed top-6 right-6 z-50 bg-field-700 text-white px-5 py-3 rounded-card shadow-card-hover font-body text-sm animate-fade-in-up">
          Pole zostalo zapisane pomyslnie
        </div>
      )}

      {/* Error toast */}
      {submitError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-card font-body text-sm">
          {submitError}
        </div>
      )}

      {/* Header */}
      <div>
        <Link
          href="/fields"
          className="inline-flex items-center gap-1 text-sm text-soil-500 hover:text-field-700 font-body transition-colors mb-3"
        >
          <span aria-hidden="true">&lt;</span> Wroc do listy pol
        </Link>
        <h1 className="font-display text-2xl text-soil-900">Dodaj nowe pole</h1>
        <p className="text-sm text-soil-500 font-body mt-1">
          Wypelnij podstawowe informacje o polu
        </p>
      </div>

      {/* GML Import Mode Section */}
      <Card padding="lg">
        <h2 className="font-display text-lg text-soil-900 mb-4">Źródło danych</h2>

        {/* Mode selector */}
        <div className="space-y-3 mb-5">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="input-mode"
              checked={importMode === 'manual'}
              onChange={() => {
                setImportMode('manual');
                setParseError(null);
              }}
              className="w-4 h-4 text-field-700 focus:ring-field-500"
            />
            <span className="text-sm font-medium text-soil-700 font-body">
              Rysuj ręcznie
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="input-mode"
              checked={importMode === 'import'}
              onChange={() => setImportMode('import')}
              className="w-4 h-4 text-field-700 focus:ring-field-500"
            />
            <span className="text-sm font-medium text-soil-700 font-body">
              Importuj z pliku GML
            </span>
          </label>
        </div>

        {/* File upload section (shown when import mode selected) */}
        {importMode === 'import' && (
          <div className="space-y-4 border-t border-soil-200 pt-4">
            {/* File picker */}
            <div>
              <label className="text-sm font-medium text-soil-700 font-body mb-2 block">
                Plik GML
              </label>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="gml-file"
                  className="px-4 py-2 text-sm font-medium text-field-800 bg-field-100 hover:bg-field-200 rounded-button cursor-pointer transition-colors font-body"
                >
                  Wybierz plik
                </label>
                <input
                  id="gml-file"
                  type="file"
                  accept=".gml,.xml"
                  onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <span className="text-sm text-soil-600 font-body flex-1">
                  {gmlFile ? gmlFile.name : 'Nie wybrano pliku'}
                </span>
              </div>
              <p className="text-xs text-soil-400 font-body mt-1">
                Obsługiwane formaty: ARiMR (działki, uprawy), GML/OGR
              </p>
            </div>

            {/* Field selector (multi-field GML) */}
            {parsedFields.length > 1 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-soil-700 font-body">
                  Wybierz pole do dodania:
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto border border-soil-200 rounded-card p-3">
                  {parsedFields.map((field, idx) => (
                    <label
                      key={field.fid}
                      className="flex items-center gap-3 p-2 hover:bg-soil-50 rounded cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="gml-field-selector"
                        checked={selectedFieldIndex === idx}
                        onChange={() => setSelectedFieldIndex(idx)}
                        className="w-4 h-4 text-field-700 focus:ring-field-500"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-soil-900 font-body">
                          {field.name}
                        </p>
                        <p className="text-xs text-soil-500 font-body">
                          {field.areaHectares.toFixed(2)} ha
                          {field.cropName && ` · ${field.cropName}`}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleUseGmlField(selectedFieldIndex, parsedFields)}
                  className="px-4 py-2 text-sm font-medium text-white bg-field-700 hover:bg-field-800 rounded-button transition-colors font-body"
                >
                  Użyj wybranego pola
                </button>
              </div>
            )}

            {/* Status messages at the bottom */}
            {isParsing && (
              <div className="text-sm text-soil-600 font-body py-2">
                Analizowanie pliku...
              </div>
            )}

            {parseError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-card font-body text-sm">
                {parseError}
              </div>
            )}

            {parsedFields.length === 1 && (
              <div className="bg-field-50 border border-field-200 text-field-800 px-4 py-3 rounded-card font-body text-sm">
                ✓ Dane z pliku GML zostały wczytane. Możesz je edytować poniżej.
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Section A: Podstawowe informacje */}
        <Card padding="lg">
          <h2 className="font-display text-lg text-soil-900 mb-4">Podstawowe informacje</h2>

          <div className="space-y-4">
            {/* Gospodarstwo */}
            <div>
              <label htmlFor="farm-select" className={labelClassName}>
                Gospodarstwo <span className="text-red-600">*</span>
              </label>
              {isLoadingFarms ? (
                <div className="text-sm text-soil-500 font-body py-2">Ladowanie gospodarstw...</div>
              ) : realFarms.length === 0 ? (
                <div className="text-sm text-red-600 font-body py-2">
                  Brak gospodarstw.{' '}
                  <Link href="/settings" className="underline hover:text-red-700">
                    Dodaj gospodarstwo w ustawieniach
                  </Link>
                </div>
              ) : realFarms.length === 1 ? (
                <div className="text-sm text-soil-700 font-body py-2">{realFarms[0].name}</div>
              ) : (
                <select
                  id="farm-select"
                  value={selectedFarmId}
                  onChange={(e) => setSelectedFarmId(e.target.value)}
                  className={inputClassName}
                >
                  {realFarms.map((f) => (
                    <option key={f.farmId} value={f.farmId}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Nazwa pola */}
            <div>
              <label htmlFor="field-name" className={labelClassName}>
                Nazwa pola <span className="text-red-600">*</span>
              </label>
              <input
                id="field-name"
                type="text"
                maxLength={60}
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="np. Pole za stodola"
                className={`${inputClassName} ${errors.name ? 'border-red-400 focus:ring-red-300 focus:border-red-500' : ''}`}
              />
              {errors.name && (
                <p className="text-red-600 text-xs font-body mt-1">{errors.name}</p>
              )}
            </div>

            {/* Lokalizacja */}
            <div>
              <span className={labelClassName}>Granice pola</span>
              <p className="text-xs text-soil-400 font-body mb-2">
                Narysuj granice pola na mapie. Kliknij wierzcholki, aby je przesunac.
              </p>

              {MAPBOX_TOKEN ? (
                <FieldBoundaryEditor
                  accessToken={MAPBOX_TOKEN}
                  value={boundary}
                  onChange={handleBoundaryChange}
                  center={mapCenter}
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-soil-200 rounded-card bg-soil-50/50">
                  <svg
                    className="w-10 h-10 text-soil-300 mb-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z"
                    />
                  </svg>
                  <p className="text-sm text-soil-500 font-body text-center max-w-xs">
                    Rysowanie granic na mapie jest tymczasowo niedostepne
                  </p>
                </div>
              )}
            </div>

            {/* Powierzchnia */}
            <div>
              <label htmlFor="field-area" className={labelClassName}>
                Powierzchnia (ha) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="field-area"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.area}
                  onChange={(e) => updateField('area', e.target.value)}
                  placeholder="0.00"
                  disabled={!!boundary}
                  className={`${inputClassName} font-mono pr-10 ${errors.area ? 'border-red-400 focus:ring-red-300 focus:border-red-500' : ''} ${boundary ? 'bg-soil-100 text-soil-500 cursor-not-allowed' : ''}`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-soil-400 font-body pointer-events-none">
                  ha
                </span>
              </div>
              {boundary && (
                <p className="text-soil-400 text-xs font-body mt-1">Obliczone automatycznie z granic pola</p>
              )}
              {errors.area && (
                <p className="text-red-600 text-xs font-body mt-1">{errors.area}</p>
              )}
            </div>

            {/* Kategoria gleby */}
            <div>
              <label htmlFor="field-soil" className={labelClassName}>
                Kategoria gleby
              </label>
              <select
                id="field-soil"
                value={formData.soilCategory}
                onChange={(e) => updateField('soilCategory', e.target.value)}
                className={inputClassName}
              >
                {SOIL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Kolor identyfikacyjny */}
            <div>
              <span className={labelClassName}>Kolor identyfikacyjny</span>
              <div className="flex flex-wrap gap-2.5 mt-0.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Wybierz kolor ${hex}`}
                    onClick={() => updateField('color', hex)}
                    className={`w-9 h-9 rounded-full transition-all ${
                      formData.color === hex
                        ? 'ring-2 ring-field-700 ring-offset-2'
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Section B: Uprawa */}
        <Card padding="lg">
          <h2 className="font-display text-lg text-soil-900 mb-4">Uprawa</h2>

          <div className="space-y-4">
            {/* Aktualna uprawa */}
            <div>
              <label htmlFor="field-current-crop" className={labelClassName}>
                Aktualna uprawa
              </label>
              <input
                id="field-current-crop"
                type="text"
                value={formData.currentCrop}
                onChange={(e) => updateField('currentCrop', e.target.value)}
                placeholder="np. Pszenica ozima"
                className={inputClassName}
              />
            </div>

            {/* Odmiana */}
            <div>
              <label htmlFor="field-variety" className={labelClassName}>
                Odmiana <span className="text-soil-400 font-normal">(opcjonalne)</span>
              </label>
              <input
                id="field-variety"
                type="text"
                value={formData.variety}
                onChange={(e) => updateField('variety', e.target.value)}
                placeholder="np. Artist"
                className={inputClassName}
              />
            </div>

            {/* Poprzednia uprawa */}
            <div>
              <label htmlFor="field-prev-crop" className={labelClassName}>
                Poprzednia uprawa
              </label>
              <input
                id="field-prev-crop"
                type="text"
                value={formData.previousCrop}
                onChange={(e) => updateField('previousCrop', e.target.value)}
                placeholder="np. Rzepak ozimy"
                className={inputClassName}
              />
            </div>
          </div>
        </Card>

        {/* Form actions */}
        <div className="flex items-center justify-end gap-3 pt-2 pb-8">
          <Link
            href="/fields"
            className="px-5 py-2.5 text-sm font-medium text-soil-600 border border-soil-300 rounded-button hover:bg-soil-100 transition-colors font-body"
          >
            Anuluj
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || isLoadingFarms || !selectedFarmId}
            className="px-5 py-2.5 text-sm font-medium text-white bg-field-700 hover:bg-field-800 active:bg-field-900 rounded-button transition-colors font-body disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Zapisywanie...' : 'Zapisz pole'}
          </button>
        </div>
      </form>
    </div>
  );
}
