'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useCallSession } from '@/hooks/use-communication-calls';
import { callCommTranscribeCall, callCommAnalyzeCallSentiment } from '@/lib/firebase-callable';
import { Badge } from '@/components/ui/badge';

const STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  ringing: { label: 'Dzwoni', variant: 'info' },
  in_progress: { label: 'W trakcie', variant: 'warning' },
  completed: { label: 'Zakonczone', variant: 'success' },
  failed: { label: 'Nieudane', variant: 'warning' },
  missed: { label: 'Nieodebrane', variant: 'info' },
};

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'text-green-700 bg-green-50',
  neutral: 'text-yellow-700 bg-yellow-50',
  negative: 'text-red-700 bg-red-50',
};

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleString('pl-PL');
}

function fmtDuration(seconds: number | null): string {
  if (seconds == null) return '\u2014';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function CallSessionDetailPage() {
  const params = useParams();
  const callSessionId = params.callSessionId as string;
  const { data, loading, error, refetch } = useCallSession(callSessionId);

  const [transcribing, setTranscribing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  async function handleTranscribe() {
    setTranscribing(true);
    try {
      await callCommTranscribeCall({ callSessionId });
      refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Blad transkrypcji');
    } finally {
      setTranscribing(false);
    }
  }

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      await callCommAnalyzeCallSentiment({ callSessionId });
      refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Blad analizy');
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-soil-400 font-body">Ladowanie szczegulow polaczenia...</div>;
  }

  if (error) {
    return <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">{error}</div>;
  }

  if (!data) {
    return <div className="text-center py-12 text-soil-400 font-body">Nie znaleziono polaczenia.</div>;
  }

  const st = STATUS_BADGE[data.status] ?? { label: data.status, variant: 'info' as const };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/communication/calls" className="text-soil-400 hover:text-soil-600">&larr;</Link>
          <div>
            <h1 className="font-display text-xl font-bold text-soil-900">{data.contactName}</h1>
            <p className="font-mono text-sm text-soil-400">
              {data.contactPhone} &middot; {data.direction === 'outbound' ? 'Wychodzace' : 'Przychodzace'}
            </p>
          </div>
        </div>
        <Badge variant={st.variant}>{st.label}</Badge>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-soil-200 p-4">
          <p className="text-xs text-soil-400 font-body">Czas trwania</p>
          <p className="text-lg font-mono font-bold text-soil-800 mt-1">{fmtDuration(data.durationSeconds)}</p>
        </div>
        <div className="bg-white rounded-xl border border-soil-200 p-4">
          <p className="text-xs text-soil-400 font-body">Rozpoczecie</p>
          <p className="text-sm font-mono text-soil-800 mt-1">{fmtDate(data.startedAt as { seconds: number } | null)}</p>
        </div>
        <div className="bg-white rounded-xl border border-soil-200 p-4">
          <p className="text-xs text-soil-400 font-body">Zakonczenie</p>
          <p className="text-sm font-mono text-soil-800 mt-1">{fmtDate(data.endedAt as { seconds: number } | null)}</p>
        </div>
        <div className="bg-white rounded-xl border border-soil-200 p-4">
          <p className="text-xs text-soil-400 font-body">Agent</p>
          <p className="text-sm font-body text-soil-800 mt-1">{data.assignedTo}</p>
        </div>
      </div>

      {/* Recording */}
      {data.recordingUrl && (
        <div className="bg-white rounded-xl border border-soil-200 p-4">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-3">Nagranie</h2>
          <audio controls className="w-full">
            <source src={data.recordingUrl} />
          </audio>
        </div>
      )}

      {/* Transcript */}
      <div className="bg-white rounded-xl border border-soil-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-semibold text-soil-800">Transkrypcja</h2>
          {data.status === 'completed' && !data.transcriptText && (
            <button onClick={handleTranscribe} disabled={transcribing}
              className="px-3 py-1.5 bg-field-600 text-white text-xs rounded-lg font-body hover:bg-field-700 disabled:opacity-50">
              {transcribing ? 'Transkrybowanie...' : 'Transkrybuj'}
            </button>
          )}
        </div>
        {data.transcriptText ? (
          <p className="font-body text-sm text-soil-700 whitespace-pre-wrap">{data.transcriptText}</p>
        ) : (
          <p className="font-body text-sm text-soil-400">Brak transkrypcji. Kliknij &ldquo;Transkrybuj&rdquo; aby wygenerowac.</p>
        )}
      </div>

      {/* Sentiment analysis */}
      <div className="bg-white rounded-xl border border-soil-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-semibold text-soil-800">Analiza sentymentu</h2>
          {data.transcriptText && !data.sentimentScore && (
            <button onClick={handleAnalyze} disabled={analyzing}
              className="px-3 py-1.5 bg-field-600 text-white text-xs rounded-lg font-body hover:bg-field-700 disabled:opacity-50">
              {analyzing ? 'Analizowanie...' : 'Analizuj sentyment'}
            </button>
          )}
        </div>

        {data.sentimentScore != null ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className={`px-3 py-1.5 rounded-lg font-body text-sm font-medium ${SENTIMENT_COLOR[data.sentimentLabel ?? ''] ?? 'bg-soil-100 text-soil-600'}`}>
                {data.sentimentLabel === 'positive' ? 'Pozytywny' : data.sentimentLabel === 'negative' ? 'Negatywny' : 'Neutralny'}
              </div>
              <span className="font-mono text-lg font-bold text-soil-800">{data.sentimentScore}/100</span>
            </div>
            {data.aiCoachingNotes && (
              <div className="p-3 bg-soil-50 rounded-lg">
                <p className="text-xs font-body font-medium text-soil-500 mb-1">AI Coaching</p>
                <p className="font-body text-sm text-soil-700">{data.aiCoachingNotes}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="font-body text-sm text-soil-400">
            {data.transcriptText
              ? 'Kliknij "Analizuj sentyment" aby ocenic rozmowe.'
              : 'Najpierw wygeneruj transkrypcje.'}
          </p>
        )}
      </div>
    </div>
  );
}
