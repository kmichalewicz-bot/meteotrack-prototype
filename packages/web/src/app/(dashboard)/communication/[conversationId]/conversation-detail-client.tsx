'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useConversation, useTemplates } from '@/hooks/use-communication';
import { callCommSendMessage, callCommArchiveConversation } from '@/lib/firebase-callable';
import { Badge } from '@/components/ui/badge';

const CHANNEL_COLOR: Record<string, string> = {
  whatsapp: 'bg-green-100 text-green-700',
  sms: 'bg-blue-100 text-blue-700',
  email: 'bg-purple-100 text-purple-700',
};

const STATUS_ICON: Record<string, string> = {
  pending: '\u23F3',
  sent: '\u2713',
  delivered: '\u2713\u2713',
  read: '\u2713\u2713',
  failed: '\u2717',
};

function fmtTime(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleDateString('pl-PL');
}

export default function ConversationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as string;

  const { data, loading, error, refetch } = useConversation(conversationId);
  const { data: templatesData } = useTemplates();

  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data.messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!messageBody.trim() || sending) return;

    setSending(true);
    setSendError(null);
    try {
      await callCommSendMessage({ conversationId, body: messageBody.trim() });
      setMessageBody('');
      refetch();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Blad wysylania');
    } finally {
      setSending(false);
    }
  }

  async function handleArchive() {
    if (!confirm('Czy na pewno chcesz zarchiwizowac te konwersacje?')) return;
    try {
      await callCommArchiveConversation({ conversationId });
      router.push('/communication');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Blad archiwizacji');
    }
  }

  function insertTemplate(body: string) {
    setMessageBody(body);
    setShowTemplates(false);
  }

  const conv = data.conversation;

  // Group messages by date
  let lastDate = '';

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-soil-200">
        <div className="flex items-center gap-3">
          <Link href="/communication"
            className="text-soil-400 hover:text-soil-600 transition-colors">
            &larr;
          </Link>
          {conv && (
            <>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${CHANNEL_COLOR[conv.channel] ?? 'bg-soil-100 text-soil-600'}`}>
                {conv.channel === 'whatsapp' ? 'WA' : conv.channel === 'sms' ? 'SMS' : 'EM'}
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-soil-900">{conv.contactName}</h1>
                <p className="font-mono text-xs text-soil-400">{conv.contactPhone} &middot; {conv.channel}</p>
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {conv && (
            <Badge variant={conv.status === 'active' ? 'success' : 'info'} size="sm">
              {conv.status === 'active' ? 'Aktywna' : conv.status === 'archived' ? 'Zarchiwizowana' : conv.status}
            </Badge>
          )}
          {conv?.status === 'active' && (
            <button onClick={handleArchive}
              className="px-3 py-1.5 text-xs font-body text-soil-500 border border-soil-200 rounded-lg hover:bg-soil-50">
              Archiwizuj
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 mt-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex-1 flex items-center justify-center text-soil-400 font-body">
          Ladowanie konwersacji...
        </div>
      )}

      {/* Messages */}
      {!loading && (
        <div className="flex-1 overflow-y-auto py-4 space-y-1">
          {data.messages.length === 0 && (
            <div className="text-center py-12 text-soil-400 font-body">
              Brak wiadomosci w tej konwersacji. Wyslij pierwsza wiadomosc ponizej.
            </div>
          )}

          {data.messages.map((msg) => {
            const msgDate = fmtDate(msg.createdAt as { seconds: number } | null);
            let showDateSep = false;
            if (msgDate && msgDate !== lastDate) {
              lastDate = msgDate;
              showDateSep = true;
            }

            const isOutbound = msg.direction === 'outbound';

            return (
              <div key={msg.id}>
                {showDateSep && (
                  <div className="flex items-center justify-center py-3">
                    <span className="px-3 py-1 bg-soil-100 text-soil-500 text-xs font-body rounded-full">
                      {msgDate}
                    </span>
                  </div>
                )}

                <div className={`flex ${isOutbound ? 'justify-end' : 'justify-start'} px-2`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                    isOutbound
                      ? 'bg-field-600 text-white rounded-br-md'
                      : 'bg-white border border-soil-200 text-soil-800 rounded-bl-md'
                  }`}>
                    <p className="font-body text-sm whitespace-pre-wrap break-words">{msg.body}</p>

                    {msg.mediaUrl && (
                      <a href={msg.mediaUrl} target="_blank" rel="noopener noreferrer"
                        className={`block mt-1 text-xs underline ${isOutbound ? 'text-white/80' : 'text-field-600'}`}>
                        Zalacznik
                      </a>
                    )}

                    <div className={`flex items-center justify-end gap-1 mt-1 ${
                      isOutbound ? 'text-white/60' : 'text-soil-400'
                    }`}>
                      <span className="text-[10px] font-mono">
                        {fmtTime(msg.sentAt as { seconds: number } | null) ||
                         fmtTime(msg.createdAt as { seconds: number } | null)}
                      </span>
                      {isOutbound && (
                        <span className={`text-[10px] ${msg.status === 'failed' ? 'text-red-300' : ''}`}>
                          {STATUS_ICON[msg.status] ?? ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Send form */}
      {conv?.status === 'active' && (
        <div className="border-t border-soil-200 pt-3">
          {sendError && (
            <div className="mb-2 p-2 bg-red-50 text-red-700 rounded-lg text-xs font-body">
              {sendError}
            </div>
          )}

          {/* Template picker */}
          {showTemplates && (
            <div className="mb-2 bg-white border border-soil-200 rounded-lg max-h-40 overflow-y-auto">
              {templatesData.templates.length === 0 ? (
                <p className="p-3 text-sm text-soil-400 font-body">Brak szablonow</p>
              ) : (
                templatesData.templates.map((tpl) => (
                  <button key={tpl.id} onClick={() => insertTemplate(tpl.body)}
                    className="w-full text-left px-3 py-2 hover:bg-soil-50 border-b border-soil-100 last:border-0">
                    <span className="font-body text-sm font-medium text-soil-700">{tpl.name}</span>
                    <span className="ml-2 text-xs text-soil-400">{tpl.channel}</span>
                    <p className="font-body text-xs text-soil-500 truncate mt-0.5">{tpl.body}</p>
                  </button>
                ))
              )}
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-end gap-2">
            <button type="button" onClick={() => setShowTemplates(!showTemplates)}
              className="flex-shrink-0 px-3 py-2.5 text-sm font-body text-soil-500 border border-soil-200 rounded-lg hover:bg-soil-50"
              title="Szablony">
              TPL
            </button>

            <textarea
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder="Napisz wiadomosc..."
              rows={1}
              className="flex-1 border border-soil-200 rounded-lg px-3 py-2.5 text-sm font-body resize-none focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
            />

            <button type="submit" disabled={sending || !messageBody.trim()}
              className="flex-shrink-0 px-4 py-2.5 bg-field-600 text-white rounded-lg text-sm font-body font-medium hover:bg-field-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              {sending ? 'Wysylanie...' : 'Wyslij'}
            </button>
          </form>
        </div>
      )}

      {conv?.status !== 'active' && !loading && conv && (
        <div className="border-t border-soil-200 pt-3 text-center">
          <p className="text-sm text-soil-400 font-body">
            Konwersacja {conv.status === 'archived' ? 'zarchiwizowana' : 'zamknieta'} — nie mozna wysylac wiadomosci.
          </p>
        </div>
      )}
    </div>
  );
}
