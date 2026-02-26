'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTemplates } from '@/hooks/use-communication';
import { callCommCreateTemplate } from '@/lib/firebase-callable';
import { Badge } from '@/components/ui/badge';

const CHANNEL_OPTIONS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
];

const CATEGORY_OPTIONS = [
  { value: 'welcome', label: 'Powitanie' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'appointment', label: 'Wizyta' },
  { value: 'custom', label: 'Wlasny' },
];

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleDateString('pl-PL');
}

export default function TemplatesPage() {
  const [channelFilter, setChannelFilter] = useState('');
  const { data, loading, error, refetch } = useTemplates(channelFilter || undefined);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    channel: 'whatsapp',
    body: '',
    variables: '',
    category: 'custom',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.body.trim()) return;

    setSaving(true);
    setSaveError(null);
    try {
      const variables = form.variables
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);

      await callCommCreateTemplate({
        name: form.name.trim(),
        channel: form.channel,
        body: form.body.trim(),
        variables: variables.length > 0 ? variables : undefined,
        category: form.category,
      });

      setForm({ name: '', channel: 'whatsapp', body: '', variables: '', category: 'custom' });
      setShowForm(false);
      refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Blad zapisu szablonu');
    } finally {
      setSaving(false);
    }
  }

  // Extract variables from template body (e.g., {{imie}})
  const detectedVars = form.body.match(/\{\{(\w+)\}\}/g)?.map((v) => v.slice(2, -2)) ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/communication"
            className="text-soil-400 hover:text-soil-600 transition-colors">
            &larr;
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-soil-900">Szablony wiadomosci</h1>
            <p className="font-body text-sm text-soil-500 mt-1">
              Zarzadzaj szablonami dla WhatsApp, SMS i email
            </p>
          </div>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body font-medium hover:bg-field-700 transition-colors">
          {showForm ? 'Anuluj' : 'Nowy szablon'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-soil-200 p-6 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Nowy szablon</h2>

          {saveError && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">
              {saveError}
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-body font-medium text-soil-700 mb-1">Nazwa</label>
                <input type="text" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="np. Powitanie nowego klienta"
                  className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-body font-medium text-soil-700 mb-1">Kanal</label>
                  <select value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
                    {CHANNEL_OPTIONS.map((ch) => (
                      <option key={ch.value} value={ch.value}>{ch.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-body font-medium text-soil-700 mb-1">Kategoria</label>
                  <select value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-body font-medium text-soil-700 mb-1">
                Tresc szablonu
              </label>
              <textarea value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder={"Dzien dobry {{imie}},\n\nDziekujemy za kontakt..."}
                rows={4}
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-field-500" />
              {detectedVars.length > 0 && (
                <p className="mt-1 text-xs text-soil-400 font-body">
                  Wykryte zmienne: {detectedVars.map((v) => `{{${v}}}`).join(', ')}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-body font-medium text-soil-700 mb-1">
                Zmienne (opcjonalnie, oddzielone przecinkami)
              </label>
              <input type="text" value={form.variables}
                onChange={(e) => setForm({ ...form, variables: e.target.value })}
                placeholder="imie, nazwisko, firma"
                className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={saving || !form.name.trim() || !form.body.trim()}
                className="px-5 py-2 bg-field-600 text-white rounded-lg text-sm font-body font-medium hover:bg-field-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                {saving ? 'Zapisywanie...' : 'Utworz szablon'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-3">
        <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)}
          className="border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
          <option value="">Wszystkie kanaly</option>
          {CHANNEL_OPTIONS.map((ch) => (
            <option key={ch.value} value={ch.value}>{ch.label}</option>
          ))}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12 text-soil-400 font-body">Ladowanie szablonow...</div>
      )}

      {/* Empty state */}
      {!loading && data.templates.length === 0 && (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-600 font-body text-lg mb-2">Brak szablonow</p>
          <p className="text-sm text-soil-400 font-body">
            Kliknij &ldquo;Nowy szablon&rdquo; aby utworzyc pierwszy szablon wiadomosci.
          </p>
        </div>
      )}

      {/* Template list */}
      {!loading && data.templates.length > 0 && (
        <div className="grid gap-4">
          {data.templates.map((tpl) => (
            <div key={tpl.id}
              className="bg-white rounded-xl border border-soil-200 p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-body font-medium text-soil-800">{tpl.name}</h3>
                    <Badge variant={tpl.isActive ? 'success' : 'warning'} size="sm">
                      {tpl.isActive ? 'Aktywny' : 'Nieaktywny'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-mono text-soil-400">{tpl.channel}</span>
                    <span className="text-xs text-soil-300">&middot;</span>
                    <span className="text-xs font-body text-soil-400">{tpl.category}</span>
                    <span className="text-xs text-soil-300">&middot;</span>
                    <span className="text-xs font-mono text-soil-400">{fmtDate(tpl.createdAt as { seconds: number } | null)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 p-3 bg-soil-50 rounded-lg">
                <p className="font-body text-sm text-soil-700 whitespace-pre-wrap">{tpl.body}</p>
              </div>

              {tpl.variables.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {tpl.variables.map((v) => (
                    <span key={v} className="px-2 py-0.5 bg-field-50 text-field-700 text-xs font-mono rounded">
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
