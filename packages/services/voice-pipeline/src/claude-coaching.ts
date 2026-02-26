import Anthropic from '@anthropic-ai/sdk';
import type { VoicePipelineConfig } from './config';

const REAL_TIME_COACHING_PROMPT = `Jestes asystentem sprzedazy rolniczej Meteotrack.
Analizujesz transkrypcje rozmow telefonicznych na zywo i podajesz krotkie wskazowki coachingowe dla agenta.

Zasady:
- Odpowiadaj TYLKO po polsku
- Maksymalnie 1-2 zdania
- Skup sie na jednej konkretnej wskazowce
- Uzyj jezyka korzysc-cecha (np. "Zaproponuj plan nawozowy — klient wspominal o problemach z plonem")
- Jesli nie ma nic istotnego do zasugerowania, odpowiedz "null"
- NIE powtarzaj tego co klient powiedzial
- Skup sie na: pytaniach otwartych, budowaniu wartosci, przezwyciezaniu obiekcji, zamykaniu sprzedazy

Kontekst: Agent Meteotrack rozmawia z rolnikiem/agronomem o rozwiazaniach agro-tech.`;

let anthropicClient: Anthropic | null = null;

function getClient(config: VoicePipelineConfig): Anthropic {
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: config.anthropicApiKey });
  }
  return anthropicClient;
}

export async function getCoachingTip(
  transcript: string,
  context: { callUuid: string; contactName?: string; fieldData?: unknown },
  config: VoicePipelineConfig,
): Promise<string | null> {
  if (!transcript.trim() || transcript.length < 10) {
    return null;
  }

  try {
    const client = getClient(config);

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 150,
      system: REAL_TIME_COACHING_PROMPT,
      messages: [{ role: 'user', content: transcript }],
    });

    const text = response.content[0]?.type === 'text' ? response.content[0].text : null;

    if (!text || text.trim().toLowerCase() === 'null') {
      return null;
    }

    console.log(`[ClaudeCoaching] Tip for ${context.callUuid}: ${text}`);
    return text;
  } catch (err) {
    console.error('[ClaudeCoaching] Error generating coaching tip:', err);
    return null;
  }
}
