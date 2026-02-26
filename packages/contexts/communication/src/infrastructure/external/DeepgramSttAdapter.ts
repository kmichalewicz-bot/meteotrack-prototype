import type { SttProvider } from '../../domain/ports/driven';

/**
 * Deepgram Nova-2 STT adapter for Polish language transcription.
 * Requires DEEPGRAM_API_KEY.
 */
export class DeepgramSttAdapter implements SttProvider {
  constructor(private readonly apiKey: string) {}

  async transcribe(audioUrl: string, language: string): Promise<string> {
    const response = await fetch('https://api.deepgram.com/v1/listen?model=nova-2&language=' + encodeURIComponent(language) + '&punctuate=true&diarize=true', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${this.apiKey}`,
      },
      body: JSON.stringify({ url: audioUrl }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Deepgram API error: ${response.status} ${body}`);
    }

    const data = await response.json() as {
      results: {
        channels: Array<{
          alternatives: Array<{ transcript: string }>;
        }>;
      };
    };

    return data.results.channels[0]?.alternatives[0]?.transcript ?? '';
  }
}
