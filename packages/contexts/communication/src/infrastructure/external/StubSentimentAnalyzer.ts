import type { SentimentAnalyzer, SentimentAnalysisResult } from '../../domain/ports/driven';
import type { SentimentLabel } from '../../domain/value-objects';

export class StubSentimentAnalyzer implements SentimentAnalyzer {
  async analyze(transcript: string, context?: { contactName?: string; direction?: string }): Promise<SentimentAnalysisResult> {
    const positiveWords = ['dziekuje', 'swietnie', 'doskonale', 'super', 'zgadzam', 'tak'];
    const negativeWords = ['problem', 'nie', 'zly', 'reklamacja', 'niezadowolony', 'skargi'];

    const lower = transcript.toLowerCase();
    const posCount = positiveWords.filter((w) => lower.includes(w)).length;
    const negCount = negativeWords.filter((w) => lower.includes(w)).length;

    const score = Math.max(0, Math.min(100, 50 + (posCount - negCount) * 15));
    const label: SentimentLabel = score >= 65 ? 'positive' : score <= 35 ? 'negative' : 'neutral';

    return {
      score,
      label,
      coachingNotes: `[Stub] Positive signals: ${posCount}, Negative signals: ${negCount}`,
      summary: `[Stub] Analiza rozmowy z ${context?.contactName ?? 'kontaktem'}.`,
    };
  }
}
