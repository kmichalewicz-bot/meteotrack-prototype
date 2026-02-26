'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  callCommListCallSessions,
  callCommGetCallSession,
  callCommListAgentStatuses,
} from '@/lib/firebase-callable';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CallSessionDto {
  id: string; contactId: string; contactName: string; contactPhone: string;
  direction: string; status: string; durationSeconds: number | null;
  recordingUrl: string | null; transcriptText: string | null;
  sentimentScore: number | null; sentimentLabel: string | null;
  aiCoachingNotes: string | null; assignedTo: string;
  vonageSessionId: string | null;
  startedAt: unknown; endedAt: unknown; createdAt: unknown; updatedAt: unknown;
}

export interface AgentStatusDto {
  userId: string; status: string;
  currentCallSessionId: string | null;
  dailyCallCount: number; dailyTalkTimeSeconds: number;
  lastActivityAt: unknown;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
interface ApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

const SESSIONS_DEFAULT: { sessions: CallSessionDto[]; total: number } = { sessions: [], total: 0 };

export function useCallSessions(filters?: { contactId?: string; agentId?: string }) {
  const [data, setData] = useState(SESSIONS_DEFAULT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await callCommListCallSessions(filters);
      setData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad pobierania polaczen');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

const SESSION_DEFAULT: CallSessionDto | null = null;

export function useCallSession(callSessionId: string | null) {
  const [data, setData] = useState<CallSessionDto | null>(SESSION_DEFAULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!callSessionId) return;
    setLoading(true);
    try {
      const result = await callCommGetCallSession({ callSessionId });
      setData(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Blad');
    } finally {
      setLoading(false);
    }
  }, [callSessionId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

const AGENTS_DEFAULT: { agents: AgentStatusDto[] } = { agents: [] };

export function useAgentStatuses() {
  const [data, setData] = useState(AGENTS_DEFAULT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await callCommListAgentStatuses();
      setData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}
