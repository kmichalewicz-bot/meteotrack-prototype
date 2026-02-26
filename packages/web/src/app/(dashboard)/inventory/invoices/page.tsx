'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { InventoryNav } from '@/components/inventory/inventory-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';

import { useInvoices } from '@/lib/use-inventory-api';
import { callApproveInvoice, callRejectInvoice, callSyncKsef, callSaveKsefConfig, callGetKsefConfig, callOcrInvoice, callCreateInvoice } from '@/lib/firebase-callable';
import { useMockData } from '@/lib/mock-data-context';
import type { InvoiceImport, InvoiceImportStatus, InvoiceLineStatus } from '@/lib/mock-data/types';

const statusConfig: Record<InvoiceImportStatus, { label: string; variant: 'warning' | 'success' | 'error' | 'info' }> = {
  pending_review: { label: 'Do zatwierdzenia', variant: 'warning' },
  approved: { label: 'Zatwierdzona', variant: 'success' },
  rejected: { label: 'Odrzucona', variant: 'error' },
  partially_approved: { label: 'Czesciowo', variant: 'info' },
};

const lineStatusConfig: Record<InvoiceLineStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' }> = {
  matched: { label: 'Dopasowano', variant: 'success' },
  review: { label: 'Sprawdz', variant: 'warning' },
  rejected: { label: 'Odrzucono', variant: 'error' },
  manual: { label: 'Reczne', variant: 'neutral' },
};

const sourceLabels: Record<string, string> = { ksef: 'KSeF', ocr: 'OCR', manual: 'Reczna' };

interface OcrLineItem {
  product_name: string;
  quantity: number | null;
  unit: string | null;
  unit_price_net: number | null;
  value_net: number | null;
  vat_rate: string | null;
  value_gross: number | null;
  guessed_category: string;
}

function toDate(v: unknown): Date {
  if (v instanceof Date) return v;
  if (typeof v === 'string') return new Date(v);
  if (v && typeof v === 'object') {
    const s = (v as Record<string, unknown>)._seconds ?? (v as Record<string, unknown>).seconds;
    if (typeof s === 'number') return new Date(s * 1000);
  }
  return new Date(NaN);
}

function formatDate(v: unknown): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 90 ? 'bg-field-500' : pct >= 80 ? 'bg-harvest-500' : 'bg-red-400';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 rounded-full bg-soil-100">
        <div className={`${color} h-1.5 rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-soil-500 tabular-nums">{pct}%</span>
    </div>
  );
}

export default function InvoicesPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const { invoices: rawInvoices, loading, source, refetch } = useInvoices();
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [showKsefConfig, setShowKsefConfig] = useState(false);
  const [ksefNip, setKsefNip] = useState('');
  const [ksefToken, setKsefToken] = useState('');
  const [ksefSaving, setKsefSaving] = useState(false);
  const [ksefConfigured, setKsefConfigured] = useState(false);
  const [showOcrPanel, setShowOcrPanel] = useState(false);
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrPreview, setOcrPreview] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<{
    raw_text: string;
    confidence: number;
    extracted: {
      invoice_number: string | null;
      invoice_date: string | null;
      supplier_name: string | null;
      supplier_nip: string | null;
      total_net: number | null;
      total_vat: number | null;
      total_gross: number | null;
      items: OcrLineItem[];
    };
  } | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check KSeF config on mount
  useEffect(() => {
    callGetKsefConfig({ farm_id: farmId })
      .then((res) => {
        setKsefConfigured(res.data.configured);
        if (res.data.nip) setKsefNip(res.data.nip);
      })
      .catch(() => {});
  }, [farmId]);

  async function handleSyncKsef() {
    if (!ksefConfigured) {
      setShowKsefConfig(true);
      return;
    }
    setSyncLoading(true);
    setSyncResult(null);
    try {
      const result = await callSyncKsef({ farm_id: farmId });
      setSyncResult(result.data.message);
      if (result.data.synced > 0) refetch();
    } catch (err) {
      setSyncResult('Blad synchronizacji: ' + (err instanceof Error ? err.message : 'nieznany blad'));
    } finally {
      setSyncLoading(false);
    }
  }

  async function handleSaveKsefConfig() {
    if (!ksefNip || !ksefToken) return;
    setKsefSaving(true);
    try {
      await callSaveKsefConfig({ farm_id: farmId, nip: ksefNip, token: ksefToken, environment: 'test' });
      setKsefConfigured(true);
      setShowKsefConfig(false);
      setKsefToken('');
    } catch (err) {
      alert('Blad zapisu: ' + (err instanceof Error ? err.message : ''));
    } finally {
      setKsefSaving(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrFile(file);
    setOcrResult(null);
    setOcrError(null);
    // Preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => setOcrPreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setOcrPreview(null);
    }
  }

  async function handleOcrScan() {
    if (!ocrFile) return;
    setOcrLoading(true);
    setOcrError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]); // strip data:...;base64, prefix
        };
        reader.onerror = reject;
        reader.readAsDataURL(ocrFile);
      });
      const result = await callOcrInvoice({
        farm_id: farmId,
        image_base64: base64,
        filename: ocrFile.name,
        mime_type: ocrFile.type,
      });
      setOcrResult(result.data);
    } catch (err) {
      setOcrError('Blad OCR: ' + (err instanceof Error ? err.message : 'nieznany blad'));
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleOcrApprove() {
    if (!ocrResult?.extracted) return;
    const ext = ocrResult.extracted;
    setActionLoading('ocr-save');
    try {
      await callCreateInvoice({
        farm_id: farmId,
        invoice_number: ext.invoice_number || 'OCR-' + Date.now(),
        invoice_date: ext.invoice_date || new Date().toISOString().slice(0, 10),
        supplier_name: ext.supplier_name || 'Nieznany',
        supplier_nip: ext.supplier_nip || '',
        total_net: ext.total_net || 0,
        total_vat: ext.total_vat || 0,
        total_gross: ext.total_gross || 0,
        source: 'ocr',
        ocr_confidence: ocrResult.confidence,
        items: (ext.items || []).map((item: OcrLineItem) => ({
          product_name: item.product_name,
          quantity: item.quantity || 0,
          unit: item.unit || 'szt',
          unit_price_net: item.unit_price_net || 0,
          total_net: item.value_net || 0,
          vat_rate: item.vat_rate || '23%',
          total_gross: item.value_gross || 0,
          guessed_category: item.guessed_category || 'other',
          status: 'review',
          match_confidence: 0,
        })),
      });
      setShowOcrPanel(false);
      setOcrFile(null);
      setOcrPreview(null);
      setOcrResult(null);
      refetch();
    } catch (err) {
      alert('Blad zapisu faktury: ' + (err instanceof Error ? err.message : ''));
    } finally {
      setActionLoading(null);
    }
  }

  function handleOcrCancel() {
    setShowOcrPanel(false);
    setOcrFile(null);
    setOcrPreview(null);
    setOcrResult(null);
    setOcrError(null);
  }

  const invoices = rawInvoices as InvoiceImport[];
  const pendingCount = invoices.filter((i) => i.status === 'pending_review').length;

  async function handleApprove(invoiceId: string) {
    setActionLoading(invoiceId);
    try {
      await callApproveInvoice({ farm_id: farmId, invoice_id: invoiceId });
      refetch();
    } catch (err) {
      alert('Blad zatwierdzania: ' + (err instanceof Error ? err.message : 'nieznany blad'));
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(invoiceId: string) {
    setActionLoading(invoiceId);
    try {
      await callRejectInvoice({ farm_id: farmId, invoice_id: invoiceId });
      refetch();
    } catch (err) {
      alert('Blad odrzucania: ' + (err instanceof Error ? err.message : 'nieznany blad'));
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-soil-900">Kolejka faktur</h1>
            <p className="font-body text-sm text-soil-500 mt-1">
              {pendingCount > 0 ? `${pendingCount} faktur wymaga zatwierdzenia` : 'Wszystkie faktury zatwierdzone'}
            </p>
          </div>
          <DataSourceBadge source={source} loading={loading} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncKsef}
            disabled={syncLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-soil-200 rounded-lg text-sm font-body font-medium text-soil-700 hover:bg-soil-50 transition-colors disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1V9M3 5L7 9L11 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M1 11V12.5H13V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            {syncLoading ? 'Synchronizacja...' : 'Synchronizuj KSeF'}
          </button>
          <button
            onClick={() => setShowOcrPanel(!showOcrPanel)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.3" />
              <path d="M3 3L5 5M11 3L9 5M3 11L5 9M11 11L9 9" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
            </svg>
            Skanuj fakture (OCR)
          </button>
        </div>
      </div>

      {/* Section Navigation */}
      <InventoryNav />

      {/* KSeF Sync result */}
      {syncResult && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-field-50 border border-field-200 animate-fade-in-up">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-field-600 shrink-0">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-body text-sm text-field-800 font-medium">{syncResult}</span>
          <button onClick={() => setSyncResult(null)} className="ml-auto text-soil-400 hover:text-soil-600">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}

      {/* KSeF Config panel */}
      {showKsefConfig && (
        <Card className="animate-fade-in-up border-2 border-harvest-200">
          <h3 className="font-display text-base font-bold text-soil-900 mb-1">Konfiguracja KSeF</h3>
          <p className="font-body text-sm text-soil-500 mb-4">Podaj NIP i token autoryzacyjny ze srodowiska testowego KSeF</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">NIP</label>
              <input
                type="text"
                value={ksefNip}
                onChange={(e) => setKsefNip(e.target.value)}
                placeholder="np. 1234567890"
                className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Token autoryzacyjny</label>
              <input
                type="password"
                value={ksefToken}
                onChange={(e) => setKsefToken(e.target.value)}
                placeholder="Token z ksef-test.mf.gov.pl"
                className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
              />
            </div>
          </div>
          <div className="flex items-center justify-between mt-4">
            <span className="font-body text-xs text-soil-400">Srodowisko: ksef-test.mf.gov.pl (testowe)</span>
            <div className="flex gap-2">
              <button onClick={() => setShowKsefConfig(false)} className="px-4 py-2 text-sm font-body font-medium text-soil-600 hover:text-soil-800 transition-colors">Anuluj</button>
              <button
                onClick={handleSaveKsefConfig}
                disabled={ksefSaving || !ksefNip || !ksefToken}
                className="px-4 py-2 bg-harvest-600 text-white rounded-lg text-sm font-body font-medium hover:bg-harvest-700 transition-colors disabled:opacity-50"
              >
                {ksefSaving ? 'Zapisywanie...' : 'Zapisz i synchronizuj'}
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* OCR Scanner panel */}
      {showOcrPanel && (
        <Card className="animate-fade-in-up border-2 border-field-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-soil-900">Skanuj fakture</h3>
            <button onClick={handleOcrCancel} className="text-soil-400 hover:text-soil-600">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
            </button>
          </div>

          <p className="font-body text-sm text-soil-500 mb-4">
            Wgraj zdjecie lub PDF faktury. System rozpozna dane i pozycje za pomoca OCR.
          </p>

          {/* File upload area */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/heic,application/pdf"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!ocrFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-soil-200 rounded-xl p-8 text-center cursor-pointer hover:border-field-400 hover:bg-field-50/30 transition-colors"
            >
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="mx-auto mb-3 text-soil-300">
                <rect x="4" y="4" width="32" height="32" rx="4" stroke="currentColor" strokeWidth="2" />
                <circle cx="20" cy="18" r="6" stroke="currentColor" strokeWidth="2" />
                <path d="M4 30L14 22L20 28L26 20L36 30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="font-body text-sm font-medium text-soil-600">Kliknij aby wybrac plik</p>
              <p className="font-body text-xs text-soil-400 mt-1">JPG, PNG, HEIC lub PDF (max 10MB)</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Preview + file info */}
              <div className="flex gap-4">
                {ocrPreview ? (
                  <img src={ocrPreview} alt="Podglad" className="w-40 h-56 object-cover rounded-lg border border-soil-200" />
                ) : (
                  <div className="w-40 h-56 bg-soil-50 rounded-lg border border-soil-200 flex items-center justify-center">
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="text-soil-300">
                      <rect x="6" y="4" width="20" height="24" rx="2" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M11 10H21M11 14H21M11 18H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-body text-sm font-medium text-soil-900">{ocrFile.name}</p>
                  <p className="font-body text-xs text-soil-400 mt-1">{(ocrFile.size / 1024).toFixed(0)} KB &middot; {ocrFile.type}</p>
                  <button
                    onClick={() => { setOcrFile(null); setOcrPreview(null); setOcrResult(null); }}
                    className="font-body text-xs text-red-500 hover:text-red-700 mt-2"
                  >
                    Zmien plik
                  </button>
                </div>
              </div>

              {/* Scan button */}
              {!ocrResult && !ocrLoading && (
                <button
                  onClick={handleOcrScan}
                  className="w-full px-4 py-3 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors"
                >
                  Rozpoznaj fakture
                </button>
              )}

              {/* Loading */}
              {ocrLoading && (
                <div className="flex items-center justify-center gap-3 py-6">
                  <div className="w-5 h-5 border-2 border-field-300 border-t-field-700 rounded-full animate-spin" />
                  <span className="font-body text-sm text-soil-600">Rozpoznawanie tekstu...</span>
                </div>
              )}

              {/* Error */}
              {ocrError && (
                <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="font-body text-sm text-red-700">{ocrError}</p>
                  <button onClick={handleOcrScan} className="font-body text-xs text-red-500 hover:text-red-700 mt-1">Sprobuj ponownie</button>
                </div>
              )}

              {/* OCR Results */}
              {ocrResult?.extracted && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-field-600">
                      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.3" />
                      <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="font-body text-sm font-medium text-field-800">
                      Rozpoznano (pewnosc: {Math.round(ocrResult.confidence * 100)}%)
                    </span>
                  </div>

                  {/* Extracted header info */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">Nr faktury</p>
                      <p className="font-body text-sm font-medium text-soil-900">{ocrResult.extracted.invoice_number || '\u2014'}</p>
                    </div>
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">Data</p>
                      <p className="font-body text-sm font-medium text-soil-900">{ocrResult.extracted.invoice_date || '\u2014'}</p>
                    </div>
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">Sprzedawca</p>
                      <p className="font-body text-sm font-medium text-soil-900">{ocrResult.extracted.supplier_name || '\u2014'}</p>
                    </div>
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">NIP</p>
                      <p className="font-body text-sm font-medium text-soil-900">{ocrResult.extracted.supplier_nip || '\u2014'}</p>
                    </div>
                  </div>

                  {/* Extracted totals */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">Netto</p>
                      <p className="font-mono text-sm font-semibold text-soil-900">{ocrResult.extracted.total_net?.toLocaleString('pl-PL') ?? '\u2014'} PLN</p>
                    </div>
                    <div className="bg-soil-50 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-soil-400">VAT</p>
                      <p className="font-mono text-sm font-semibold text-soil-900">{ocrResult.extracted.total_vat?.toLocaleString('pl-PL') ?? '\u2014'} PLN</p>
                    </div>
                    <div className="bg-field-50 border border-field-200 rounded-lg px-3 py-2">
                      <p className="font-body text-xs text-field-600">Brutto</p>
                      <p className="font-mono text-sm font-bold text-field-800">{ocrResult.extracted.total_gross?.toLocaleString('pl-PL') ?? '\u2014'} PLN</p>
                    </div>
                  </div>

                  {/* Extracted line items */}
                  {ocrResult.extracted.items.length > 0 && (
                    <div>
                      <p className="font-body text-xs font-medium text-soil-500 mb-2">Pozycje ({ocrResult.extracted.items.length})</p>
                      <div className="border border-soil-100 rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-soil-50">
                              <th className="text-left px-3 py-2 font-body font-medium text-soil-400 text-xs">Produkt</th>
                              <th className="text-right px-3 py-2 font-body font-medium text-soil-400 text-xs">Ilosc</th>
                              <th className="text-right px-3 py-2 font-body font-medium text-soil-400 text-xs">Cena netto</th>
                              <th className="text-right px-3 py-2 font-body font-medium text-soil-400 text-xs">Brutto</th>
                              <th className="text-left px-3 py-2 font-body font-medium text-soil-400 text-xs">Kat.</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ocrResult.extracted.items.map((item: OcrLineItem, idx: number) => (
                              <tr key={idx} className="border-t border-soil-50">
                                <td className="px-3 py-2 font-body text-sm text-soil-900">{item.product_name}</td>
                                <td className="px-3 py-2 text-right font-mono text-sm text-soil-700">{item.quantity} {item.unit}</td>
                                <td className="px-3 py-2 text-right font-mono text-sm text-soil-700">{item.unit_price_net?.toLocaleString('pl-PL')}</td>
                                <td className="px-3 py-2 text-right font-mono text-sm font-medium text-soil-900">{item.value_gross?.toLocaleString('pl-PL')}</td>
                                <td className="px-3 py-2 font-body text-xs text-soil-500">{item.guessed_category}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={handleOcrCancel} className="px-4 py-2 text-sm font-body font-medium text-soil-500 hover:text-soil-700">Anuluj</button>
                    <button
                      onClick={handleOcrApprove}
                      className="px-5 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors"
                    >
                      Dodaj do kolejki faktur
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Invoice list */}
      <div className="space-y-4">
        {invoices.map((inv) => {
          const status = statusConfig[inv.status];
          const isExpanded = expandedId === inv.id;
          const matchedCount = inv.items.filter((i) => i.status === 'matched').length;
          const reviewCount = inv.items.filter((i) => i.status === 'review').length;

          return (
            <Card key={inv.id} className="animate-fade-in-up" padding="none">
              {/* Invoice header */}
              <div
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-soil-50/50 transition-colors"
                onClick={() => setExpandedId(isExpanded ? null : inv.id)}
              >
                {/* Source icon */}
                <div className="w-10 h-10 rounded-lg bg-soil-50 flex items-center justify-center text-soil-500 shrink-0">
                  {inv.source === 'ksef' ? (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
                      <path d="M7 6H13M7 10H13M7 14H10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-soil-900">{inv.invoice_number}</span>
                    <Badge variant={status.variant} size="sm">{status.label}</Badge>
                    <Badge variant="neutral" size="sm">{sourceLabels[inv.source]}</Badge>
                    {inv.ocr_confidence !== undefined && (
                      <span className="font-mono text-xs text-soil-400">OCR: {Math.round(inv.ocr_confidence * 100)}%</span>
                    )}
                  </div>
                  <p className="font-body text-xs text-soil-500 mt-0.5">
                    {inv.supplier_name}
                    {inv.supplier_nip && <span className="text-soil-400"> &middot; NIP: {inv.supplier_nip}</span>}
                    <span className="text-soil-400"> &middot; {formatDate(inv.invoice_date)}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="font-mono text-base font-semibold text-soil-900 tabular-nums">
                      {inv.total_gross.toLocaleString('pl-PL')}
                    </span>
                    <span className="text-sm text-soil-500 ml-1">PLN</span>
                    <p className="font-body text-xs text-soil-400">
                      {matchedCount} dopasowanych
                      {reviewCount > 0 && <span className="text-harvest-600"> &middot; {reviewCount} do sprawdzenia</span>}
                    </p>
                  </div>

                  <svg
                    width="16" height="16" viewBox="0 0 16 16" fill="none"
                    className={`text-soil-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                  >
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Expanded: line items */}
              {isExpanded && (
                <div className="border-t border-soil-100">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-soil-50/50">
                        <th className="text-left px-5 py-2 font-body font-medium text-soil-400 text-xs">Pozycja z faktury</th>
                        <th className="text-left px-3 py-2 font-body font-medium text-soil-400 text-xs">Dopasowany produkt</th>
                        <th className="text-left px-3 py-2 font-body font-medium text-soil-400 text-xs">Pewnosc</th>
                        <th className="text-right px-3 py-2 font-body font-medium text-soil-400 text-xs">Ilosc</th>
                        <th className="text-right px-3 py-2 font-body font-medium text-soil-400 text-xs">Wartosc brutto</th>
                        <th className="text-center px-5 py-2 font-body font-medium text-soil-400 text-xs">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.items.map((item, idx) => {
                        const lineStatus = lineStatusConfig[item.status];
                        return (
                          <tr key={idx} className="border-b border-soil-50 hover:bg-soil-50/50 transition-colors">
                            <td className="px-5 py-2.5 font-body text-sm text-soil-900">{item.product_name}</td>
                            <td className="px-3 py-2.5 font-body text-sm text-soil-700">
                              {item.matched_product_name ?? <span className="text-soil-300 italic">Brak dopasowania</span>}
                            </td>
                            <td className="px-3 py-2.5">
                              {item.match_confidence !== undefined ? (
                                <ConfidenceBar value={item.match_confidence} />
                              ) : (
                                <span className="text-soil-300">&mdash;</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-sm text-soil-900 tabular-nums">
                              {item.quantity} {item.unit}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-sm text-soil-900 tabular-nums">
                              {item.total_gross.toLocaleString('pl-PL')} zl
                            </td>
                            <td className="px-5 py-2.5 text-center">
                              <Badge variant={lineStatus.variant} size="sm">{lineStatus.label}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {inv.status === 'pending_review' && (
                    <div className="flex justify-end gap-2 px-5 py-3 bg-soil-50/30">
                      <button
                        onClick={() => handleReject(inv.id)}
                        disabled={actionLoading === inv.id}
                        className="px-4 py-2 text-sm font-body font-medium text-soil-500 hover:text-red-600 transition-colors disabled:opacity-50"
                      >
                        Odrzuc
                      </button>
                      <button
                        onClick={() => handleApprove(inv.id)}
                        disabled={actionLoading === inv.id}
                        className="px-4 py-2 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors disabled:opacity-50"
                      >
                        {actionLoading === inv.id ? 'Zatwierdzanie...' : 'Zatwierdz i dodaj do magazynu'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
