import type { TtsProvider } from '../../domain/ports/driven';

/**
 * ElevenLabs Turbo v2.5 TTS adapter.
 * Requires ELEVENLABS_API_KEY.
 */
export class ElevenLabsTtsAdapter implements TtsProvider {
  constructor(private readonly apiKey: string) {}

  async synthesize(text: string, voiceId: string): Promise<Buffer> {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': this.apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`ElevenLabs API error: ${response.status} ${body}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
