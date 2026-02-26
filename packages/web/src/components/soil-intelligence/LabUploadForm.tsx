'use client';

import { useState, useCallback, useRef, type DragEvent, type ChangeEvent } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { parseCsvLabData, parseJsonLabData, validateParsedPoints } from '@/lib/soil-intelligence/parseCsvLabData';
import type { ParseResult, ParsedSamplePoint } from '@/lib/soil-intelligence/parseCsvLabData';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface LabUploadFormProps {
  fieldId: string;
  fieldName: string;
  onUploadComplete?: (points: ParsedSamplePoint[], fieldName: string | null) => void;
}

type Step = 'upload' | 'preview' | 'done';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LabUploadForm({ fieldId: _fieldId, fieldName, onUploadComplete }: LabUploadFormProps) {
  void _fieldId; // reserved for future Firestore persistence
  const [step, setStep] = useState<Step>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  // validationResult merged into parseResult.errors/warnings inline
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) return;

      let result: ParseResult;
      if (file.name.toLowerCase().endsWith('.json')) {
        result = parseJsonLabData(content);
      } else {
        result = parseCsvLabData(content);
      }

      const validation = validateParsedPoints(result.points);
      result.errors.push(...validation.errors);
      result.warnings.push(...validation.warnings);

      setParseResult(result);
      setStep('preview');
    };
    reader.readAsText(file);
  }, []);

  const handleDrag = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleSubmit = useCallback(() => {
    if (!parseResult || parseResult.points.length === 0) return;
    onUploadComplete?.(parseResult.points, parseResult.fieldName);
    setStep('done');
  }, [parseResult, onUploadComplete]);

  const handleReset = useCallback(() => {
    setStep('upload');
    setFileName(null);
    setParseResult(null);
    if (inputRef.current) inputRef.current.value = '';
  }, []);

  // -- Upload step --
  if (step === 'upload' || (step === 'preview' && !parseResult)) {
    return (
      <Card className="animate-fade-in-up">
        <h3 className="font-display text-base text-soil-900 mb-2">Importuj wyniki laboratoryjne</h3>
        <p className="font-body text-xs text-soil-500 mb-4">
          Dodaj plik CSV lub JSON z wynikami CEC/kompleksu sorpcyjnego.
          Wspierany format: FarmTech Opole.
        </p>

        <div
          className={`relative border-2 border-dashed rounded-card p-8 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-field-500 bg-field-50'
              : 'border-soil-300 bg-soil-50 hover:border-soil-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.json,.txt"
            className="hidden"
            onChange={handleChange}
          />
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-field-100 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-field-600">
              <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z" />
            </svg>
          </div>
          <p className="font-body text-sm text-soil-700 font-medium">
            Przeciagnij plik tutaj lub kliknij
          </p>
          <p className="font-body text-xs text-soil-400 mt-1">
            CSV, JSON (max 200 probek)
          </p>
        </div>
      </Card>
    );
  }

  // -- Preview step --
  if (step === 'preview' && parseResult) {
    const hasErrors = parseResult.errors.length > 0;
    const canSubmit = parseResult.points.length > 0;

    return (
      <Card className="animate-fade-in-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base text-soil-900">Podglad danych</h3>
          <div className="flex items-center gap-2">
            <Badge variant="neutral" size="sm">{fileName}</Badge>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-body text-soil-500 hover:text-soil-700"
            >
              Zmien plik
            </button>
          </div>
        </div>

        {/* Errors */}
        {parseResult.errors.length > 0 && (
          <div className="mb-3 space-y-1">
            {parseResult.errors.map((err, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-red-50 border border-red-200 rounded-input text-xs text-red-700 font-body">
                <span className="font-semibold">Blad</span>
                {err.row > 0 && <span className="text-red-500">wiersz {err.row}</span>}
                <span>{err.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Warnings */}
        {parseResult.warnings.length > 0 && (
          <div className="mb-3 space-y-1">
            {parseResult.warnings.map((warn, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-harvest-50 border border-harvest-200 rounded-input text-xs text-harvest-700 font-body">
                <span className="font-semibold">Uwaga</span>
                {warn.row > 0 && <span className="text-harvest-500">wiersz {warn.row}</span>}
                <span>{warn.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Preview table */}
        {parseResult.points.length > 0 && (
          <div className="overflow-x-auto -mx-5 px-5 mb-4">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-soil-200">
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">Nr</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">CEC</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">Ca%</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">Mg%</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">K%</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2 pr-2">Na%</th>
                  <th className="font-body text-[10px] text-soil-500 uppercase tracking-wider pb-2">pH</th>
                </tr>
              </thead>
              <tbody>
                {parseResult.points.slice(0, 10).map((p, i) => (
                  <tr key={i} className="border-b border-soil-50">
                    <td className="font-mono text-xs text-soil-700 py-1.5 pr-2">{p.sample_number}</td>
                    <td className="font-mono text-xs text-soil-800 py-1.5 pr-2 font-semibold">{p.cec_me_per_100g}</td>
                    <td className="font-mono text-xs text-soil-700 py-1.5 pr-2">{p.calcium_pct}</td>
                    <td className="font-mono text-xs text-soil-700 py-1.5 pr-2">{p.magnesium_pct}</td>
                    <td className="font-mono text-xs text-soil-700 py-1.5 pr-2">{p.potassium_pct}</td>
                    <td className="font-mono text-xs text-soil-700 py-1.5 pr-2">{p.sodium_pct}</td>
                    <td className="font-mono text-xs text-soil-700 py-1.5">{p.ph_kcl ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parseResult.points.length > 10 && (
              <p className="text-xs text-soil-400 font-body mt-1">
                ...i {parseResult.points.length - 10} wiecej probek
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-soil-200">
          <span className="font-body text-xs text-soil-500">
            {parseResult.points.length} {parseResult.points.length === 1 ? 'probka' : 'probek'} do importu
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 border border-soil-200 text-soil-600 rounded-button text-xs font-body font-medium hover:bg-soil-50 transition-colors"
            >
              Anuluj
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit || hasErrors}
              className={`px-4 py-1.5 rounded-button text-xs font-body font-medium transition-colors ${
                canSubmit && !hasErrors
                  ? 'bg-field-700 text-white hover:bg-field-800'
                  : 'bg-soil-200 text-soil-400 cursor-not-allowed'
              }`}
            >
              Dodaj {parseResult.points.length} probek do pola {fieldName}
            </button>
          </div>
        </div>
      </Card>
    );
  }

  // -- Done step --
  return (
    <Card className="animate-fade-in-up">
      <div className="text-center py-6">
        <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-field-100 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-field-600">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
        </div>
        <p className="font-body text-sm text-soil-700 font-medium">
          Zaimportowano {parseResult?.points.length ?? 0} probek!
        </p>
        <p className="font-body text-xs text-soil-500 mt-1">
          Dane zostaly dodane do pola {fieldName}. Analiza jest w trakcie przetwarzania.
        </p>
      </div>
    </Card>
  );
}
