'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  callCommListConversations,
  callCommGetConversation,
  callCommListTemplates,
} from '@/lib/firebase-callable';

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export interface ConversationDto {
  id: string; contactId: string; contactName: string; contactPhone: string;
  channel: string; status: string; lastMessageAt: unknown;
  lastMessagePreview: string | null; unreadCount: number;
  assignedTo: string | null; tags: string[];
  createdAt: unknown; updatedAt: unknown;
}

export interface MessageDto {
  id: string; conversationId: string; direction: string; channel: string;
  body: string; mediaUrl: string | null; status: string;
  senderType: string; senderId: string | null;
  sentAt: unknown; deliveredAt: unknown; readAt: unknown; createdAt: unknown;
}

export interface TemplateDto {
  id: string; name: string; channel: string; body: string;
  variables: string[]; category: string; isActive: boolean;
  createdAt: unknown; updatedAt: unknown;
}

interface CommApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function useCommFetch<T>(fetcher: () => Promise<{ data: T }>, defaultValue: T): CommApiState<T> {
  const [data, setData] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad pobierania danych');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Conversation hooks
// ---------------------------------------------------------------------------

const CONVERSATIONS_DEFAULT: { conversations: ConversationDto[]; total: number } = {
  conversations: [],
  total: 0,
};

export function useConversations(filters?: {
  assignedTo?: string; channel?: string; status?: string; search?: string;
}) {
  return useCommFetch(
    () => callCommListConversations(filters),
    CONVERSATIONS_DEFAULT,
  );
}

const CONVERSATION_DEFAULT: { conversation: ConversationDto | null; messages: MessageDto[] } = {
  conversation: null,
  messages: [],
};

export function useConversation(conversationId: string | null) {
  const [data, setData] = useState(CONVERSATION_DEFAULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const result = await callCommGetConversation({ conversationId });
      setData(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Blad');
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Template hooks
// ---------------------------------------------------------------------------

const TEMPLATES_DEFAULT: { templates: TemplateDto[] } = {
  templates: [],
};

export function useTemplates(channel?: string) {
  return useCommFetch(
    () => callCommListTemplates(channel ? { channel } : undefined),
    TEMPLATES_DEFAULT,
  );
}
