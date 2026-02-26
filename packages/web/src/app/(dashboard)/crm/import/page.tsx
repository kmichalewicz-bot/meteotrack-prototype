'use client';

import { useState } from 'react';
import { useImportLogs, useImportStatus, useCrmPipelines } from '@/hooks/use-crm';
import { callCrmImportFromHubSpot, callCrmImportFromConpeek, callCrmImportFromSmsApi } from '@/lib/firebase-callable';
import { useAuth } from '@/lib/auth-context';
import { Badge } from '@/components/ui/badge';

type TabId = 'hubspot' | 'conpeek' | 'smsapi';

const TABS: { id: TabId; label: string }[] = [
  { id: 'hubspot', label: 'HubSpot' },
  { id: 'conpeek', label: 'Conpeek' },
  { id: 'smsapi', label: 'SMSAPI' },
];

const SOURCE_LABEL: Record<string, string> = { hubspot: 'HubSpot', conpeek: 'Conpeek', smsapi: 'SMSAPI' };
const STATUS_BADGE: Record<string, { label: string; variant: 'info' | 'success' | 'error' | 'warning' }> = {
  running: { label: 'W toku', variant: 'warning' },
  completed: { label: 'Ukonczony', variant: 'success' },
  failed: { label: 'Blad', variant: 'error' },
};

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleString('pl-PL');
}

export default function CrmImportPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('hubspot');
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data: logsData, refetch: refetchLogs } = useImportLogs();
  const { data: statusData } = useImportStatus(activeLogId);
  const { data: pipelinesData } = useCrmPipelines();

  // HubSpot form
  const [hsApiKey, setHsApiKey] = useState('');
  const [hsPipelineId, setHsPipelineId] = useState('');
  const [hsStageId, setHsStageId] = useState('');

  // Conpeek form
  const [cpImportType, setCpImportType] = useState<'calls' | 'sms' | 'campaigns'>('calls');
  const [cpCsv, setCpCsv] = useState('');

  // SMSAPI form
  const [saToken, setSaToken] = useState('');
  const [saDateFrom, setSaDateFrom] = useState('');
  const [saDateTo, setSaDateTo] = useState('');

  const uid = user?.uid ?? '';

  const pipelines = (pipelinesData.pipelines ?? []) as Array<{ id: string; name: string; stages: Array<{ id: string; name: string }> }>;
  const selectedPipeline = pipelines.find((p) => p.id === hsPipelineId);
  const stages = selectedPipeline?.stages ?? [];

  async function handleImport(dryRun: boolean) {
    setLoading(true);
    setMessage(null);
    try {
      let logId: string;
      if (activeTab === 'hubspot') {
        const res = await callCrmImportFromHubSpot({
          apiKey: hsApiKey, pipelineId: hsPipelineId, defaultStageId: hsStageId,
          defaultOwnerId: uid, dryRun,
        });
        logId = res.data.importLogId;
      } else if (activeTab === 'conpeek') {
        const res = await callCrmImportFromConpeek({
          csvContent: cpCsv, importType: cpImportType, defaultOwnerId: uid, dryRun,
        });
        logId = res.data.importLogId;
      } else {
        const res = await callCrmImportFromSmsApi({
          apiToken: saToken, dateFrom: saDateFrom || undefined, dateTo: saDateTo || undefined,
          defaultOwnerId: uid, dryRun,
        });
        logId = res.data.importLogId;
      }
      setActiveLogId(logId);
      setMessage(dryRun ? 'Dry run uruchomiony...' : 'Import uruchomiony...');
      refetchLogs();
    } catch (e: unknown) {
      setMessage(`Blad: ${e instanceof Error ? e.message : 'Nieznany blad'}`);
    } finally {
      setLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCpCsv(reader.result as string);
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Import danych do CRM</h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Jednorazowa migracja z systemow zewnetrznych. Dane mapowane na istniejace encje CRM.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-body font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-field-600 text-white'
                : 'bg-white border border-soil-200 text-soil-600 hover:bg-soil-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">
          {SOURCE_LABEL[activeTab]} Import
        </h2>

        {activeTab === 'hubspot' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-body text-soil-700 mb-1">API Key</label>
              <input type="password" value={hsApiKey} onChange={(e) => setHsApiKey(e.target.value)}
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body" placeholder="pat-..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-body text-soil-700 mb-1">Pipeline</label>
                <select value={hsPipelineId} onChange={(e) => { setHsPipelineId(e.target.value); setHsStageId(''); }}
                  className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
                  <option value="">Wybierz pipeline...</option>
                  {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-body text-soil-700 mb-1">Domyslny etap</label>
                <select value={hsStageId} onChange={(e) => setHsStageId(e.target.value)}
                  className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
                  <option value="">Wybierz etap...</option>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'conpeek' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-body text-soil-700 mb-1">Typ importu</label>
              <select value={cpImportType} onChange={(e) => setCpImportType(e.target.value as 'calls' | 'sms' | 'campaigns')}
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
                <option value="calls">Nagrania rozmow</option>
                <option value="sms">Konwersacje SMS</option>
                <option value="campaigns">Kontakty z kampanii</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-body text-soil-700 mb-1">Plik CSV</label>
              <input type="file" accept=".csv" onChange={handleFileUpload}
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body" />
              {cpCsv && <p className="text-xs text-soil-500 mt-1">{cpCsv.split('\n').length - 1} wierszy zaladowanych</p>}
            </div>
          </div>
        )}

        {activeTab === 'smsapi' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-body text-soil-700 mb-1">API Token</label>
              <input type="password" value={saToken} onChange={(e) => setSaToken(e.target.value)}
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body" placeholder="Token SMSAPI..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-body text-soil-700 mb-1">Data od (opcjonalnie)</label>
                <input type="date" value={saDateFrom} onChange={(e) => setSaDateFrom(e.target.value)}
                  className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body" />
              </div>
              <div>
                <label className="block text-sm font-body text-soil-700 mb-1">Data do (opcjonalnie)</label>
                <input type="date" value={saDateTo} onChange={(e) => setSaDateTo(e.target.value)}
                  className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body" />
              </div>
            </div>
          </div>
        )}

        {/* Message */}
        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm font-body ${message.startsWith('Blad') ? 'bg-red-50 text-red-700' : 'bg-field-50 text-field-700'}`}>
            {message}
          </div>
        )}

        {/* Active import status */}
        {activeLogId && statusData.id && (
          <div className="mt-4 p-4 bg-soil-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-body text-soil-700 font-medium">Status importu:</span>
              <Badge variant={STATUS_BADGE[statusData.status]?.variant ?? 'info'} size="sm">
                {STATUS_BADGE[statusData.status]?.label ?? statusData.status}
              </Badge>
              {statusData.dryRun && <Badge variant="warning" size="sm">Dry Run</Badge>}
            </div>
            <div className="grid grid-cols-4 gap-3 text-center">
              <div>
                <p className="font-mono text-lg font-bold text-soil-800">{statusData.stats.total}</p>
                <p className="text-xs text-soil-500 font-body">Razem</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-field-600">{statusData.stats.imported}</p>
                <p className="text-xs text-soil-500 font-body">Zaimportowane</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-soil-500">{statusData.stats.skipped}</p>
                <p className="text-xs text-soil-500 font-body">Pominiete (dedup)</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-red-600">{statusData.stats.failed}</p>
                <p className="text-xs text-soil-500 font-body">Bledy</p>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={() => handleImport(true)}
            disabled={loading}
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors disabled:opacity-50"
          >
            Dry Run
          </button>
          <button
            onClick={() => handleImport(false)}
            disabled={loading}
            className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Importowanie...' : 'Importuj'}
          </button>
        </div>
      </div>

      {/* Import history */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Historia importow</h2>
        {logsData.logs.length === 0 ? (
          <p className="text-sm text-soil-400 font-body">Brak historii importow.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-left text-xs text-soil-500 uppercase tracking-wider border-b border-soil-200">
                  <th className="pb-2 pr-4">Data</th>
                  <th className="pb-2 pr-4">Zrodlo</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2 pr-4">Razem</th>
                  <th className="pb-2 pr-4">Import.</th>
                  <th className="pb-2 pr-4">Pomin.</th>
                  <th className="pb-2">Bledy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soil-100">
                {logsData.logs.map((log) => {
                  const st = STATUS_BADGE[log.status] ?? { label: log.status, variant: 'info' as const };
                  return (
                    <tr key={log.id} className="hover:bg-soil-50 cursor-pointer" onClick={() => setActiveLogId(log.id)}>
                      <td className="py-2 pr-4 text-soil-700 font-mono text-xs">{fmtDate(log.startedAt)}</td>
                      <td className="py-2 pr-4">{SOURCE_LABEL[log.source] ?? log.source}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={st.variant} size="sm">{st.label}</Badge>
                        {log.dryRun && <span className="ml-1 text-xs text-soil-400">(dry)</span>}
                      </td>
                      <td className="py-2 pr-4 font-mono">{log.stats.total}</td>
                      <td className="py-2 pr-4 font-mono text-field-600">{log.stats.imported}</td>
                      <td className="py-2 pr-4 font-mono text-soil-500">{log.stats.skipped}</td>
                      <td className="py-2 font-mono text-red-600">{log.stats.failed}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
