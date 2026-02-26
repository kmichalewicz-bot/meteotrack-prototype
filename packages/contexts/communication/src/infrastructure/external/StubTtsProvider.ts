import type { TtsProvider } from '../../domain/ports/driven';

/**
 * Stub implementation of TtsProvider for development without ElevenLabs API key.
 * Replace with ElevenLabsTtsAdapter when ELEVENLABS_API_KEY is configured.
 */
export class StubTtsProvider implements TtsProvider {
  async synthesize(text: string, voiceId: string): Promise<Buffer> {
    console.log(`[StubTtsProvider] Synthesizing "${text.slice(0, 50)}..." with voice ${voiceId}`);
    return Buffer.from('stub-audio-data');
  }
}
