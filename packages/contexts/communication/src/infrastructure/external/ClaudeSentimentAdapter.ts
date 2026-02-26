import Anthropic from '@anthropic-ai/sdk';
import type { SentimentAnalyzer, SentimentAnalysisResult } from '../../domain/ports/driven';
import type { SentimentLabel } from '../../domain/value-objects';

const SYSTEM_PROMPT = `Jestes ekspertem analizy rozmow sprzedazowych w branzy rolniczej (agro-tech, precision agriculture).
Analizujesz transkrypcje rozmow telefonicznych miedzy opiekunami klienta a rolnikami.

Odpowiedz WYLACZNIE validnym JSON (bez markdown, bez backtickow):
{
  "score": <0-100>,
  "label": "<positive|neutral|negative>",
  "coachingNotes": "<konkretne wskazowki dla opiekuna, max 3 zdania po polsku>",
  "summary": "<2-3 zdania podsumowania rozmowy po polsku>"
}

Oceniaj na podstawie:
- Zadowolenie klienta i sygnaly zakupowe
- Jakosc obslugi przez opiekuna
- Szanse upsellingu (dodatkowe uslugi, plany nawozowe, analizy gleby)
- Obiekcje klienta i sposob ich obslugi
- Ton i emocje w rozmowie`;

function buildPrompt(transcript: string, context?: { contactName?: string; direction?: string }): string {
  const parts: string[] = [];
  if (context?.contactName) parts.push(`Kontakt: ${context.contactName}`);
  if (context?.direction) parts.push(`Kierunek: ${context.direction === 'outbound' ? 'wychodzaca' : 'przychodzaca'}`);
  parts.push(`\nTranskrypcja:\n${transcript}`);
  return parts.join('\n');
}

function parseResponse(text: string): SentimentAnalysisResult {
  try {
    const parsed = JSON.parse(text);
    const score = Math.max(0, Math.min(100, Number(parsed.score) || 50));
    const rawLabel = String(parsed.label || 'neutral');
    const label: SentimentLabel = rawLabel === 'positive' ? 'positive' : rawLabel === 'negative' ? 'negative' : 'neutral';
    return {
      score,
      label,
      coachingNotes: String(parsed.coachingNotes || ''),
      summary: String(parsed.summary || ''),
    };
  } catch {
    return { score: 50, label: 'neutral', coachingNotes: '', summary: '' };
  }
}

export class ClaudeSentimentAdapter implements SentimentAnalyzer {
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async analyze(transcript: string, context?: { contactName?: string; direction?: string }): Promise<SentimentAnalysisResult> {
    const response = await this.client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildPrompt(transcript, context) }],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      return { score: 50, label: 'neutral', coachingNotes: '', summary: '' };
    }

    return parseResponse(content.text);
  }
}
