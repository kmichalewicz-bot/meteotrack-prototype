'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { callImportFieldsFromGml, callListFarms } from '@/lib/firebase-callable';
import type { GmlImportResponse } from '@/lib/firebase-callable';
import { useMockData } from '@/lib/mock-data-context';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ImportResult = Extract<GmlImportResponse, { status: 'imported' }>;
type FarmPickerData = Extract<GmlImportResponse, { status: 'farm_selection_required' }>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STEPS = ['Plik', 'Importuj', 'Gotowe'] as const;

const MAX_FILE_SIZE_MB = 50;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ---------------------------------------------------------------------------
// Stepper
// ---------------------------------------------------------------------------

function WizardStepper({ currentStep }: { currentStep: number }) {
  return (
    <div className="w-full max-w-lg mx-auto mb-8">
      <div className="flex items-center justify-between">
        {STEPS.map((label, index) => (
          <div key={label} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-mono font-semibold transition-all duration-300 ${
                  index < currentStep
                    ? 'bg-field-200 text-field-800'
                    : index === currentStep
                      ? 'bg-field-700 text-white ring-4 ring-field-200'
                      : 'bg-soil-200 text-soil-400'
                }`}
              >
                {index < currentStep ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M2.5 8L6 11.5L13.5 4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={`text-xs mt-1.5 font-body whitespace-nowrap ${
                  index < currentStep
                    ? 'text-field-700 font-medium'
                    : index === currentStep
                      ? 'text-soil-800 font-semibold'
                      : 'text-soil-400'
                }`}
              >
                {label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={`w-10 sm:w-14 lg:w-20 h-0.5 mx-1.5 transition-colors duration-300 ${
                  index < currentStep ? 'bg-field-500' : 'bg-soil-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 0 - File Upload
// ---------------------------------------------------------------------------

function StepFileUpload({
  file,
  onFileSelected,
  onNext,
}: {
  file: File | null;
  onFileSelected: (f: File) => void;
  onNext: () => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpExpanded, setHelpExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndSet = useCallback(
    (f: File) => {
      setError(null);
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (ext !== 'gml' && ext !== 'xml') {
        setError('Nieobslugiwany format. Wybierz plik .gml lub .xml');
        return;
      }
      if (f.size > MAX_FILE_SIZE_BYTES) {
        setError(`Plik jest za duzy. Maksymalnie ${MAX_FILE_SIZE_MB} MB`);
        return;
      }
      onFileSelected(f);
    },
    [onFileSelected],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) validateAndSet(dropped);
    },
    [validateAndSet],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0];
      if (selected) validateAndSet(selected);
    },
    [validateAndSet],
  );

  return (
    <div className="animate-fade-in-up space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-display font-bold text-soil-900">
          Import dzialek z pliku GML
        </h2>
        <p className="mt-2 text-soil-500 font-body max-w-md mx-auto">
          Wgraj plik GML z Geoportalu (ARiMR) aby automatycznie zaimportowac granice Twoich pol
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-card cursor-pointer transition-all duration-200 ${
          isDragging
            ? 'border-field-500 bg-field-50 scale-[1.01]'
            : file
              ? 'border-field-400 bg-field-50/50'
              : 'border-soil-300 bg-soil-50 hover:border-soil-400 hover:bg-white'
        } p-10 sm:p-14 flex flex-col items-center justify-center text-center`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".gml,.xml"
          onChange={handleInputChange}
          className="hidden"
        />

        {file ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-field-100 flex items-center justify-center">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9 12L11 14L15 10"
                  stroke="#3D7A3D"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="12" r="9" stroke="#3D7A3D" strokeWidth="2" />
              </svg>
            </div>
            <div>
              <p className="font-body font-semibold text-soil-900">{file.name}</p>
              <p className="text-sm font-mono text-soil-500">{formatFileSize(file.size)}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="text-sm text-field-700 hover:text-field-800 font-body font-medium underline underline-offset-2"
            >
              Zmien plik
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-soil-100 flex items-center justify-center">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 16V8M12 8L9 11M12 8L15 11"
                  stroke="#7A5B4A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M20 16.7428C21.2215 15.734 22 14.2195 22 12.5C22 9.46243 19.5376 7 16.5 7C16.2815 7 16.0771 6.886 15.9661 6.69774C14.6621 4.48484 12.2544 3 9.5 3C5.35786 3 2 6.35786 2 10.5C2 12.5661 2.83545 14.4371 4.18695 15.7935"
                  stroke="#7A5B4A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="font-body font-semibold text-soil-800">
                Przeciagnij plik GML tutaj
              </p>
              <p className="text-sm text-soil-400 font-body mt-0.5">
                lub kliknij aby wybrac z dysku
              </p>
            </div>
            <p className="text-xs text-soil-400 font-body">
              Akceptowane formaty: .gml, .xml &middot; Maksymalnie {MAX_FILE_SIZE_MB} MB
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm font-body bg-red-50 px-4 py-2.5 rounded-input">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 5V8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="11" r="0.75" fill="currentColor" />
          </svg>
          {error}
        </div>
      )}

      {/* Help section */}
      <div className="border border-soil-200 rounded-card overflow-hidden">
        <button
          onClick={() => setHelpExpanded(!helpExpanded)}
          className="w-full flex items-center justify-between px-5 py-3.5 bg-soil-50 hover:bg-soil-100 transition-colors"
        >
          <span className="text-sm font-body font-medium text-soil-700">
            Jak pobrac plik GML?
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className={`text-soil-400 transition-transform duration-200 ${helpExpanded ? 'rotate-180' : ''}`}
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {helpExpanded && (
          <div className="px-5 py-4 space-y-3 animate-fade-in-up">
            {[
              { step: 1, text: 'Wejdz na geoportal.gov.pl' },
              { step: 2, text: 'Znajdz swoje dzialki na mapie' },
              { step: 3, text: 'Eksportuj dane jako plik GML' },
            ].map(({ step, text }) => (
              <div key={step} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-field-100 text-field-800 flex items-center justify-center text-xs font-mono font-semibold flex-shrink-0">
                  {step}
                </div>
                <p className="text-sm font-body text-soil-700 pt-0.5">{text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Next */}
      <div className="flex justify-end">
        <button
          onClick={onNext}
          disabled={!file}
          className={`px-6 py-2.5 rounded-button font-body font-medium text-sm transition-all duration-200 ${
            file
              ? 'bg-field-700 hover:bg-field-800 text-white shadow-card hover:shadow-card-hover'
              : 'bg-soil-200 text-soil-400 cursor-not-allowed'
          }`}
        >
          Dalej
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 1 - Confirm & Import
// ---------------------------------------------------------------------------

function StepConfirmImport({
  file,
  farms,
  selectedFarmId,
  isImporting,
  importError,
  onFarmChange,
  onBack,
  onImport,
}: {
  file: File;
  farms: { id: string; name: string }[];
  selectedFarmId: string;
  isImporting: boolean;
  importError: string | null;
  onFarmChange: (farmId: string) => void;
  onBack: () => void;
  onImport: () => void;
}) {
  return (
    <div className="animate-fade-in-up space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-display font-bold text-soil-900">Potwierdz import</h2>
        <p className="mt-2 text-soil-500 font-body">
          Plik GML zostanie przeslany do serwera i automatycznie przetworzony
        </p>
      </div>

      {/* File info */}
      <Card padding="md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-field-100 flex items-center justify-center flex-shrink-0">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="#3D7A3D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M14 2V8H20" stroke="#3D7A3D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="font-body font-semibold text-soil-900">{file.name}</p>
            <p className="text-sm font-mono text-soil-500">{formatFileSize(file.size)}</p>
          </div>
        </div>
      </Card>

      {/* Farm selector */}
      {farms.length > 1 && (
        <div>
          <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">
            Docelowe gospodarstwo
          </label>
          <select
            value={selectedFarmId}
            onChange={(e) => onFarmChange(e.target.value)}
            className="w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
          >
            <option value="">Wykryj automatycznie z pliku</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
          <p className="text-xs text-soil-400 font-body mt-1">
            Jezeli nie wybierzesz, system sprobuje wykryc gospodarstwo na podstawie kodu producenta w pliku GML
          </p>
        </div>
      )}

      {/* What will happen */}
      <Card padding="md" className="bg-soil-50/50">
        <h3 className="text-sm font-body font-semibold text-soil-800 mb-2">Co sie stanie:</h3>
        <ul className="space-y-1.5 text-sm font-body text-soil-600">
          <li className="flex items-start gap-2">
            <span className="text-field-600 mt-0.5">1.</span>
            Serwer przeanalizuje plik GML i wyodrebni dzialki oraz uprawy
          </li>
          <li className="flex items-start gap-2">
            <span className="text-field-600 mt-0.5">2.</span>
            Dla kazdej uprawy zostanie utworzone pole z granicami
          </li>
          <li className="flex items-start gap-2">
            <span className="text-field-600 mt-0.5">3.</span>
            Dzialki katastralne zostana przypisane do pol
          </li>
          <li className="flex items-start gap-2">
            <span className="text-field-600 mt-0.5">4.</span>
            Historia plodozmian zostanie zapisana
          </li>
        </ul>
      </Card>

      {/* Error */}
      {importError && (
        <div className="flex items-center gap-2 text-red-600 text-sm font-body bg-red-50 px-4 py-2.5 rounded-input border border-red-200">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 5V8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="11" r="0.75" fill="currentColor" />
          </svg>
          {importError}
        </div>
      )}

      {/* Importing spinner */}
      {isImporting && (
        <div className="flex flex-col items-center justify-center py-6 gap-3">
          <div className="w-10 h-10 border-3 border-field-700 border-t-transparent rounded-full animate-spin" />
          <p className="text-soil-600 font-body font-medium">Importowanie pliku GML...</p>
          <p className="text-xs text-soil-400 font-body">To moze potrwac do minuty</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          disabled={isImporting}
          className="px-5 py-2.5 rounded-button font-body font-medium text-sm text-soil-600 hover:text-soil-800 border border-soil-300 hover:border-soil-400 bg-white hover:bg-soil-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Wstecz
        </button>
        <button
          onClick={onImport}
          disabled={isImporting}
          className={`px-6 py-2.5 rounded-button font-body font-medium text-sm transition-all duration-200 ${
            isImporting
              ? 'bg-soil-200 text-soil-400 cursor-not-allowed'
              : 'bg-field-700 hover:bg-field-800 text-white shadow-card hover:shadow-card-hover'
          }`}
        >
          {isImporting ? 'Importowanie...' : 'Importuj'}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2 - Success
// ---------------------------------------------------------------------------

function StepSuccess({ result }: { result: ImportResult }) {
  const router = useRouter();

  return (
    <div className="animate-fade-in-up flex flex-col items-center text-center space-y-6 py-4">
      {/* Success icon */}
      <div className="w-20 h-20 rounded-full bg-field-100 flex items-center justify-center">
        <svg
          width="40"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="20" cy="20" r="16" stroke="#3D7A3D" strokeWidth="2.5" />
          <path
            d="M13 20L18 25L27 15"
            stroke="#3D7A3D"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div>
        <h2 className="text-2xl font-display font-bold text-soil-900">Import zakonczony!</h2>
        <p className="mt-2 text-soil-500 font-body">
          Plik GML zostal pomyslnie przetworzony
        </p>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Badge variant="success" size="md">
          {result.fieldsCreated} pol utworzonych
        </Badge>
        <Badge variant="info" size="md">
          {result.parcelsUpserted} dzialek
        </Badge>
        {result.cropRotationsRecorded > 0 && (
          <Badge variant="neutral" size="md">
            {result.cropRotationsRecorded} wpisow plodozmian
          </Badge>
        )}
      </div>

      {/* Auto-action info */}
      {(result.farmAutoCreated || result.producerCodeAutoLinked) && (
        <div className="w-full max-w-md px-4 py-3 bg-field-50 border border-field-200 rounded-card">
          <p className="text-sm font-body text-field-800">
            {result.farmAutoCreated
              ? `Automatycznie utworzono gospodarstwo "${result.farmName}" z kodu producenta w pliku GML.`
              : `Kod producenta ${result.kodProducenta} zostal automatycznie powiazany z gospodarstwem "${result.farmName}".`}
          </p>
        </div>
      )}

      {/* Metadata */}
      {(result.kodProducenta || result.rokKampanii) && (
        <Card padding="sm" className="w-full max-w-md">
          <div className="flex items-center justify-between text-sm font-body">
            {result.kodProducenta && (
              <div>
                <span className="text-soil-400">Kod producenta:</span>{' '}
                <span className="font-mono font-semibold text-soil-800">{result.kodProducenta}</span>
              </div>
            )}
            {result.rokKampanii > 0 && (
              <div>
                <span className="text-soil-400">Rok kampanii:</span>{' '}
                <span className="font-mono font-semibold text-soil-800">{result.rokKampanii}</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="w-full max-w-md space-y-2">
          <h3 className="text-sm font-body font-semibold text-soil-700 text-left">Ostrzezenia:</h3>
          {result.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 px-4 py-2 bg-harvest-50 border border-harvest-200 rounded-lg">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-600 shrink-0 mt-0.5">
                <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
              </svg>
              <p className="text-xs font-body text-soil-700">{w}</p>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => router.push('/fields')}
        className="px-6 py-2.5 rounded-button font-body font-medium text-sm bg-field-700 hover:bg-field-800 text-white shadow-card hover:shadow-card-hover transition-all duration-200"
      >
        Przejdz do listy pol
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 1.5 - Farm Picker (shown when backend returns farm_selection_required)
// ---------------------------------------------------------------------------

function StepFarmPicker({
  pickerData,
  isImporting,
  importError,
  onSelect,
  onBack,
}: {
  pickerData: FarmPickerData;
  isImporting: boolean;
  importError: string | null;
  onSelect: (farmId: string) => void;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState('');

  return (
    <div className="animate-fade-in-up space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-display font-bold text-soil-900">
          Wybierz gospodarstwo
        </h2>
        <p className="mt-2 text-soil-500 font-body max-w-md mx-auto">
          Plik GML zawiera kod producenta <span className="font-mono font-semibold text-soil-700">{pickerData.kodProducenta}</span>,
          ktory nie jest jeszcze przypisany do zadnego gospodarstwa.
          Wskazz do ktorego importowac dane.
        </p>
      </div>

      <div className="space-y-2">
        {pickerData.farms.map((farm) => (
          <button
            key={farm.id}
            onClick={() => setSelected(farm.id)}
            disabled={isImporting}
            className={`w-full flex items-center justify-between px-5 py-4 rounded-card border-2 transition-all duration-200 text-left ${
              selected === farm.id
                ? 'border-field-500 bg-field-50 ring-2 ring-field-200'
                : 'border-soil-200 bg-white hover:border-soil-300 hover:bg-soil-50'
            }`}
          >
            <div>
              <p className="font-body font-semibold text-soil-900">{farm.name}</p>
              {farm.producerCode && (
                <p className="text-xs font-mono text-soil-400 mt-0.5">
                  Kod: {farm.producerCode}
                </p>
              )}
            </div>
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                selected === farm.id
                  ? 'border-field-600 bg-field-600'
                  : 'border-soil-300'
              }`}
            >
              {selected === farm.id && (
                <div className="w-2 h-2 rounded-full bg-white" />
              )}
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-soil-400 font-body text-center">
        Kod producenta {pickerData.kodProducenta} zostanie automatycznie powiazany z wybranym gospodarstwem
      </p>

      {/* Error */}
      {importError && (
        <div className="flex items-center gap-2 text-red-600 text-sm font-body bg-red-50 px-4 py-2.5 rounded-input border border-red-200">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 5V8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="11" r="0.75" fill="currentColor" />
          </svg>
          {importError}
        </div>
      )}

      {/* Importing spinner */}
      {isImporting && (
        <div className="flex flex-col items-center justify-center py-4 gap-3">
          <div className="w-10 h-10 border-3 border-field-700 border-t-transparent rounded-full animate-spin" />
          <p className="text-soil-600 font-body font-medium">Importowanie pliku GML...</p>
        </div>
      )}

      <div className="flex justify-between">
        <button
          onClick={onBack}
          disabled={isImporting}
          className="px-5 py-2.5 rounded-button font-body font-medium text-sm text-soil-600 hover:text-soil-800 border border-soil-300 hover:border-soil-400 bg-white hover:bg-soil-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Wstecz
        </button>
        <button
          onClick={() => selected && onSelect(selected)}
          disabled={!selected || isImporting}
          className={`px-6 py-2.5 rounded-button font-body font-medium text-sm transition-all duration-200 ${
            selected && !isImporting
              ? 'bg-field-700 hover:bg-field-800 text-white shadow-card hover:shadow-card-hover'
              : 'bg-soil-200 text-soil-400 cursor-not-allowed'
          }`}
        >
          {isImporting ? 'Importowanie...' : 'Importuj do tego gospodarstwa'}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Wizard
// ---------------------------------------------------------------------------

interface RealFarm {
  id: string;
  name: string;
}

export default function ImportGmlPage() {
  const { refreshData } = useMockData();

  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [targetFarmId, setTargetFarmId] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [farmPickerData, setFarmPickerData] = useState<FarmPickerData | null>(null);
  // Cache file content to avoid re-reading on retry
  const gmlContentRef = useRef<string | null>(null);

  // Real farms from Firestore
  const [realFarms, setRealFarms] = useState<RealFarm[]>([]);
  const [isLoadingFarms, setIsLoadingFarms] = useState(true);

  // Fetch real farms from Firestore on mount
  useEffect(() => {
    async function loadFarms() {
      try {
        const result = await callListFarms();
        const farms = result.data.farms.map((f) => ({ id: f.id, name: f.name }));
        setRealFarms(farms);
        if (farms.length === 1) {
          setTargetFarmId(farms[0].id);
        }
      } catch (err) {
        console.error('Error loading farms:', err);
      } finally {
        setIsLoadingFarms(false);
      }
    }
    loadFarms();
  }, []);

  const doImport = useCallback(async (overrideFarmId?: string) => {
    if (!file) return;

    setIsImporting(true);
    setImportError(null);

    try {
      if (!gmlContentRef.current) {
        gmlContentRef.current = await file.text();
      }

      // Retry with backoff for emulator 429 (Too Many Requests)
      const MAX_RETRIES = 5;
      let lastErr: unknown;
      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          const res = await callImportFieldsFromGml({
            gmlContent: gmlContentRef.current,
            filename: file.name,
            targetFarmId: overrideFarmId || targetFarmId || undefined,
          });

          const data = res.data;

          if (data.status === 'farm_selection_required') {
            setFarmPickerData(data);
            setStep(3); // farm picker step
            return;
          }

          setImportResult(data);
          refreshData();
          setStep(2);
          return;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('429') || msg.toLowerCase().includes('too many')) {
            const delay = 2000 * (attempt + 1); // 2s, 4s, 6s, 8s, 10s
            await new Promise((r) => setTimeout(r, delay));
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udalo sie zaimportowac pliku GML';
      setImportError(message);
      console.error('GML import error:', err);
    } finally {
      setIsImporting(false);
    }
  }, [file, targetFarmId, refreshData]);

  const handleImport = useCallback(() => {
    doImport();
  }, [doImport]);

  const handleFarmSelected = useCallback(async (farmId: string) => {
    // Give emulator time to finish previous call
    await new Promise((r) => setTimeout(r, 500));
    doImport(farmId);
  }, [doImport]);

  return (
    <div className="max-w-2xl mx-auto py-2 space-y-2">
      <WizardStepper currentStep={step === 3 ? 1 : step} />

      {step === 0 && (
        <StepFileUpload
          file={file}
          onFileSelected={setFile}
          onNext={() => setStep(1)}
        />
      )}

      {step === 1 && file && (
        <StepConfirmImport
          file={file}
          farms={realFarms}
          selectedFarmId={targetFarmId}
          isImporting={isImporting || isLoadingFarms}
          importError={importError}
          onFarmChange={setTargetFarmId}
          onBack={() => setStep(0)}
          onImport={handleImport}
        />
      )}

      {step === 2 && importResult && <StepSuccess result={importResult} />}

      {step === 3 && farmPickerData && (
        <StepFarmPicker
          pickerData={farmPickerData}
          isImporting={isImporting}
          importError={importError}
          onSelect={handleFarmSelected}
          onBack={() => { setFarmPickerData(null); setStep(1); }}
        />
      )}
    </div>
  );
}
