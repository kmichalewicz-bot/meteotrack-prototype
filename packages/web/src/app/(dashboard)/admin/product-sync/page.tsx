'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

interface RegistryStatus {
  id: string;
  name: string;
  source: string;
  lastSyncAt: string;
  productsCount: number;
  status: 'ok' | 'warning' | 'error' | 'running';
  lastDiff?: { added: number; updated: number; withdrawn: number };
}

interface SyncLog {
  id: string;
  registryName: string;
  triggeredBy: 'CRON' | 'MANUAL';
  timestamp: string;
  summary: string;
  status: 'ok' | 'warning' | 'error';
}

interface WithdrawnProduct {
  name: string;
  registry: string;
  farmsAffected: number;
  withdrawnAt: string;
  severity: 'high' | 'medium';
}

const mockRegistries: RegistryStatus[] = [
  { id: 'mrirw-fertilizers', name: 'Nawozy MRiRW', source: 'gov.pl/rolnictwo', lastSyncAt: '2026-02-05T03:00:00Z', productsCount: 4218, status: 'ok', lastDiff: { added: 12, updated: 3, withdrawn: 0 } },
  { id: 'mrirw-swur', name: 'SWUR MRiRW', source: 'gov.pl/rolnictwo', lastSyncAt: '2026-02-05T03:02:00Z', productsCount: 1847, status: 'ok', lastDiff: { added: 0, updated: 0, withdrawn: 0 } },
  { id: 'mrirw-ppp', name: 'SOR MRiRW', source: 'gov.pl/rolnictwo', lastSyncAt: '2026-02-05T03:05:00Z', productsCount: 2156, status: 'warning', lastDiff: { added: 5, updated: 8, withdrawn: 3 } },
  { id: 'coboru', name: 'COBORU Odmian', source: 'coboru.gov.pl', lastSyncAt: '2026-01-15T03:00:00Z', productsCount: 8432, status: 'ok', lastDiff: { added: 48, updated: 0, withdrawn: 0 } },
  { id: 'eu-pesticides', name: 'EU Pesticides DB', source: 'ec.europa.eu', lastSyncAt: '2026-01-15T03:10:00Z', productsCount: 501, status: 'ok', lastDiff: { added: 2, updated: 1, withdrawn: 0 } },
];

const mockSyncLogs: SyncLog[] = [
  { id: 'log-1', registryName: 'Nawozy MRiRW', triggeredBy: 'CRON', timestamp: '2026-02-05T03:00:00Z', summary: '+12 nowych, 3 zmienione', status: 'ok' },
  { id: 'log-2', registryName: 'SOR MRiRW', triggeredBy: 'CRON', timestamp: '2026-02-05T03:05:00Z', summary: '+5 nowych, 8 zmienionych, 3 wycofane', status: 'warning' },
  { id: 'log-3', registryName: 'Nawozy MRiRW', triggeredBy: 'CRON', timestamp: '2026-01-29T03:00:00Z', summary: 'Bez zmian (hash identyczny)', status: 'ok' },
  { id: 'log-4', registryName: 'COBORU Odmian', triggeredBy: 'MANUAL', timestamp: '2026-01-15T14:22:00Z', summary: '+48 nowych odmian roslin', status: 'ok' },
  { id: 'log-5', registryName: 'SOR MRiRW', triggeredBy: 'CRON', timestamp: '2026-01-22T03:05:00Z', summary: '+2 nowych, 1 zmieniony', status: 'ok' },
];

const mockWithdrawnProducts: WithdrawnProduct[] = [
  { name: 'Chloropyrifos EC', registry: 'SOR MRiRW', farmsAffected: 12, withdrawnAt: '2026-02-05', severity: 'high' },
  { name: 'Dursban 480 EC', registry: 'SOR MRiRW', farmsAffected: 3, withdrawnAt: '2026-02-05', severity: 'high' },
  { name: 'Nawoz XYZ Granulowany', registry: 'Nawozy MRiRW', farmsAffected: 1, withdrawnAt: '2026-02-05', severity: 'medium' },
];

const statusBadge: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' }> = {
  ok: { label: 'OK', variant: 'success' },
  warning: { label: 'Uwaga', variant: 'warning' },
  error: { label: 'Blad', variant: 'error' },
  running: { label: 'Synchronizacja...', variant: 'info' },
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export default function ProductSyncPage() {
  const [syncing, setSyncing] = useState(false);
  const [autoSync, setAutoSync] = useState(true);

  const totalProducts = mockRegistries.reduce((s, r) => s + r.productsCount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/admin/crop-config" className="text-sm font-body text-field-700 hover:text-field-800 transition-colors">Admin</Link>
            <span className="text-soil-300">/</span>
            <span className="text-sm font-body text-soil-500">Baza produktow</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Synchronizacja bazy produktow</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            {totalProducts.toLocaleString('pl-PL')} produktow w bazie z {mockRegistries.length} rejestrow
          </p>
        </div>
        <button
          onClick={() => { setSyncing(true); setTimeout(() => setSyncing(false), 2000); }}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={syncing ? 'animate-spin' : ''}>
            <path d="M14 8A6 6 0 113.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M2 2V5H5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {syncing ? 'Synchronizacja...' : 'Aktualizuj wszystkie'}
        </button>
      </div>

      {/* Registry Status Table */}
      <Card className="animate-fade-in-up" padding="none">
        <div className="p-5 pb-3">
          <h3 className="font-display text-base font-bold text-soil-900">Status rejestrow</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-soil-100">
                <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Rejestr</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Zrodlo</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Ostatni sync</th>
                <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Produktow</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Ostatnie zmiany</th>
                <th className="text-center px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Status</th>
                <th className="text-right px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Akcja</th>
              </tr>
            </thead>
            <tbody>
              {mockRegistries.map((reg) => {
                const badge = statusBadge[reg.status];
                return (
                  <tr key={reg.id} className="border-b border-soil-50 hover:bg-soil-50 transition-colors">
                    <td className="px-5 py-3 font-body text-sm font-medium text-soil-900">{reg.name}</td>
                    <td className="px-3 py-3 font-body text-xs text-soil-500">{reg.source}</td>
                    <td className="px-3 py-3 font-body text-xs text-soil-500">{formatDateTime(reg.lastSyncAt)}</td>
                    <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">{reg.productsCount.toLocaleString('pl-PL')}</td>
                    <td className="px-3 py-3 font-body text-xs text-soil-500">
                      {reg.lastDiff ? (
                        <>
                          {reg.lastDiff.added > 0 && <span className="text-field-700">+{reg.lastDiff.added}</span>}
                          {reg.lastDiff.updated > 0 && <span className="text-blue-600 ml-1">{reg.lastDiff.updated} zm.</span>}
                          {reg.lastDiff.withdrawn > 0 && <span className="text-red-600 ml-1">{reg.lastDiff.withdrawn} wyc.</span>}
                          {reg.lastDiff.added === 0 && reg.lastDiff.updated === 0 && reg.lastDiff.withdrawn === 0 && (
                            <span className="text-soil-400">Bez zmian</span>
                          )}
                        </>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button className="text-xs font-body text-field-700 hover:text-field-800 transition-colors font-medium">Synchronizuj</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Withdrawn Products Alert */}
      {mockWithdrawnProducts.length > 0 && (
        <Card className="animate-fade-in-up border-l-4 border-l-red-500">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-bold text-soil-900">Wycofane produkty w uzyciu</h3>
            <Badge variant="error" size="sm">{mockWithdrawnProducts.length} produktow</Badge>
          </div>
          <div className="space-y-2">
            {mockWithdrawnProducts.map((wp, idx) => (
              <div key={idx} className="flex items-center gap-3 rounded-lg px-3 py-2.5 bg-red-50/50">
                <span className={`w-2 h-2 rounded-full shrink-0 ${wp.severity === 'high' ? 'bg-red-500' : 'bg-harvest-500'}`} />
                <div className="flex-1 min-w-0">
                  <span className="font-body text-sm font-medium text-soil-900">{wp.name}</span>
                  <span className="font-body text-xs text-soil-400 ml-2">({wp.registry})</span>
                </div>
                <span className="font-body text-xs text-red-600 font-medium shrink-0">{wp.farmsAffected} farm</span>
                <Badge variant="error" size="sm">Wycofany</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Sync History */}
      <Card className="animate-fade-in-up" padding="none">
        <div className="p-5 pb-3">
          <h3 className="font-display text-base font-bold text-soil-900">Historia synchronizacji</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-soil-100">
                <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Data i czas</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Rejestr</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Typ</th>
                <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Wynik</th>
                <th className="text-center px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Status</th>
              </tr>
            </thead>
            <tbody>
              {mockSyncLogs.map((log) => {
                const badge = statusBadge[log.status];
                return (
                  <tr key={log.id} className="border-b border-soil-50 hover:bg-soil-50 transition-colors">
                    <td className="px-5 py-3 font-body text-sm text-soil-900">{formatDateTime(log.timestamp)}</td>
                    <td className="px-3 py-3 font-body text-sm text-soil-700">{log.registryName}</td>
                    <td className="px-3 py-3">
                      <Badge variant={log.triggeredBy === 'CRON' ? 'neutral' : 'info'} size="sm">
                        {log.triggeredBy === 'CRON' ? 'Auto' : 'Reczny'}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 font-body text-xs text-soil-500">{log.summary}</td>
                    <td className="px-5 py-3 text-center">
                      <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Settings */}
      <Card className="animate-fade-in-up">
        <h3 className="font-display text-base font-bold text-soil-900 mb-4">Ustawienia synchronizacji</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm font-medium text-soil-900">Automatyczna synchronizacja</p>
              <p className="font-body text-xs text-soil-400">Rejestry MRiRW co 7 dni, COBORU i EU co 30 dni</p>
            </div>
            <button
              onClick={() => setAutoSync(!autoSync)}
              className={`relative w-11 h-6 rounded-full transition-colors ${autoSync ? 'bg-field-600' : 'bg-soil-200'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${autoSync ? 'translate-x-5' : ''}`} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm font-medium text-soil-900">Powiadomienia o wycofaniu</p>
              <p className="font-body text-xs text-soil-400">Alerty do rolnikow i zespolu Ops przy wycofaniu produktu</p>
            </div>
            <button className="relative w-11 h-6 rounded-full bg-field-600 transition-colors">
              <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow translate-x-5 transition-transform" />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm font-medium text-soil-900">Retry policy</p>
              <p className="font-body text-xs text-soil-400">3 proby z 1h odstepu w przypadku bledu pobierania</p>
            </div>
            <Badge variant="neutral" size="sm">3 proby / 1h</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
}
