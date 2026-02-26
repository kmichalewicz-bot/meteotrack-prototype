'use client';

import { Card } from '@/components/ui/card';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const mockMessages: ChatMessage[] = [
  {
    id: '1',
    role: 'user',
    content: 'Jaki nawoz powinienem zastosowac na Pole Dolne w tym sezonie?',
    timestamp: '10:23',
  },
  {
    id: '2',
    role: 'assistant',
    content:
      'Na podstawie wynikow badan gleby Pole Dolne (pH 5.2, niska zawartosc fosforu i magnezu), rekomenduje nastepujacy plan:\n\n1. **Wapnowanie** - 2t CaO/ha (wapno magnezowe) — poprawi pH do optymalnego poziomu 6.0-6.5\n2. **Polifoska 8-24-24** - 350 kg/ha — uzupelni fosfor i potas\n3. **RSM 32%** - 250 kg/ha — nawozenie azotowe startowe\n\nSzacowany koszt: 1 580 PLN/ha, szacowany ROI: +22%. Zalecam wapnowanie juz w lutym, nawozenie mineralne w marcu.',
    timestamp: '10:23',
  },
  {
    id: '3',
    role: 'user',
    content: 'Czy wapnowanie mozna zrobic razem z nawozeniem mineralnym?',
    timestamp: '10:25',
  },
  {
    id: '4',
    role: 'assistant',
    content:
      'Nie, wapnowanie i nawozenie mineralne nie powinny byc stosowane jednoczesnie. Oto dlaczego:\n\n- **Wapno + nawozy azotowe** (np. RSM) = straty azotu przez ulatnianie amoniaku\n- **Wapno + superfosfat** = obnizona przyswajalnosc fosforu\n\n**Zalecana kolejnosc:**\n1. Wapnowanie: luty (min. 4-6 tygodni przed nawozeniem)\n2. Polifoska: poczatek marca\n3. RSM: polowa marca, po ruszeniu wegetacji\n\nMinimalny odstep miedzy wapnowaniem a nawozeniem to 4 tygodnie. Przy pH 5.2 na Pole Dolne wapnowanie jest priorytetem.',
    timestamp: '10:25',
  },
];

export default function CopilotPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in-up">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <svg
            className="h-6 w-6 text-violet-500"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
            />
          </svg>
          <h1 className="font-display text-2xl font-bold text-soil-900">Copilot</h1>
        </div>
        <p className="font-body text-sm text-soil-500 mt-1">
          Asystent AI dla Twojego gospodarstwa. Zadaj pytanie o nawozenie, glebe lub plany.
        </p>
      </div>

      {/* Chat messages */}
      <Card className="flex-1 overflow-y-auto p-6 mb-4">
        <div className="space-y-6 max-w-3xl mx-auto">
          {mockMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-field-600 text-white'
                    : 'bg-soil-50 text-soil-800 border border-soil-100'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 mb-2">
                    <svg
                      className="h-3.5 w-3.5 text-violet-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                      />
                    </svg>
                    <span className="font-body text-xs font-medium text-violet-600">Copilot</span>
                  </div>
                )}
                <div
                  className={`font-body text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user' ? 'text-white' : 'text-soil-700'
                  }`}
                >
                  {msg.content}
                </div>
                <p
                  className={`font-mono text-xs mt-2 ${
                    msg.role === 'user' ? 'text-field-200' : 'text-soil-400'
                  }`}
                >
                  {msg.timestamp}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Input (disabled) */}
      <div className="rounded-xl border border-soil-200 bg-soil-50 px-4 py-3 flex items-center gap-3">
        <input
          type="text"
          disabled
          placeholder="Zadaj pytanie o Twoje gospodarstwo..."
          className="flex-1 bg-transparent font-body text-sm text-soil-400 placeholder:text-soil-300 outline-none cursor-not-allowed"
        />
        <button
          disabled
          className="rounded-lg bg-soil-200 p-2 text-soil-400 cursor-not-allowed"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
