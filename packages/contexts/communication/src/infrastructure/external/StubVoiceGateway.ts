import type { VoiceGateway, InitiateCallResult } from '../../domain/ports/driven';

/**
 * Stub implementation of VoiceGateway for development without Vonage API keys.
 * Replace with VonageVoiceAdapter when VONAGE_API_KEY is configured.
 */
export class StubVoiceGateway implements VoiceGateway {
  async initiateCall(to: string, from: string, callbackUrl: string): Promise<InitiateCallResult> {
    console.log(`[StubVoiceGateway] Initiating call to ${to} from ${from} (callback: ${callbackUrl})`);
    return {
      vonageSessionId: `stub_vonage_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      success: true,
    };
  }

  async endCall(sessionId: string): Promise<void> {
    console.log(`[StubVoiceGateway] Ending call session ${sessionId}`);
  }

  async getRecordingUrl(sessionId: string): Promise<string | null> {
    console.log(`[StubVoiceGateway] Getting recording for session ${sessionId}`);
    return `https://stub-recording.example.com/${sessionId}.mp3`;
  }
}
