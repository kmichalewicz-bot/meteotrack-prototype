import type { SttProvider } from '../../domain/ports/driven';

/**
 * Stub implementation of SttProvider for development without Deepgram API key.
 * Replace with DeepgramSttAdapter when DEEPGRAM_API_KEY is configured.
 */
export class StubSttProvider implements SttProvider {
  async transcribe(audioUrl: string, language: string): Promise<string> {
    console.log(`[StubSttProvider] Transcribing ${audioUrl} (language: ${language})`);
    return '[Stub transcript] Przykladowa transkrypcja rozmowy telefonicznej. Klient pytal o plan nawozowy na sezon 2026.';
  }
}
