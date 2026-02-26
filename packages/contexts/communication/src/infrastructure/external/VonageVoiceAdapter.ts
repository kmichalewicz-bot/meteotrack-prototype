import type { VoiceGateway, StreamingVoiceGateway, InitiateCallResult } from '../../domain/ports/driven';
import { VoiceGatewayError } from '../../domain/errors';

/**
 * Vonage Voice API v2 adapter.
 * Requires VONAGE_API_KEY, VONAGE_API_SECRET, VONAGE_APPLICATION_ID, VONAGE_PRIVATE_KEY.
 *
 * Supports both batch calls (record+connect to phone) and streaming calls
 * (WebSocket Media Streams for real-time voice pipeline on Cloud Run).
 */
export class VonageVoiceAdapter implements VoiceGateway, StreamingVoiceGateway {
  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly applicationId: string,
    private readonly fromNumber: string,
  ) {}

  async initiateCall(to: string, _from: string, callbackUrl: string): Promise<InitiateCallResult> {
    return this.makeCall(to, callbackUrl, [
      { action: 'record', eventUrl: [`${callbackUrl}/commVonageWebhook`], channels: 2 },
      { action: 'connect', endpoint: [{ type: 'phone', number: to }] },
    ]);
  }

  async initiateStreamingCall(
    to: string,
    _from: string,
    callbackUrl: string,
    mediaStreamUrl: string,
    mode: 'coaching' | 'voice_agent',
  ): Promise<InitiateCallResult> {
    return this.makeCall(to, callbackUrl, [
      { action: 'talk', text: 'Laczę z asystentem Meteotrack.' },
      {
        action: 'connect',
        endpoint: [{
          type: 'websocket',
          uri: `wss://${mediaStreamUrl}/ws`,
          'content-type': 'audio/l16;rate=16000',
          headers: { contactPhone: to, mode },
        }],
      },
    ]);
  }

  private async makeCall(
    to: string,
    callbackUrl: string,
    ncco: Record<string, unknown>[],
  ): Promise<InitiateCallResult> {
    try {
      const response = await fetch('https://api.nexmo.com/v1/calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`,
        },
        body: JSON.stringify({
          to: [{ type: 'phone', number: to }],
          from: { type: 'phone', number: this.fromNumber },
          ncco,
          event_url: [`${callbackUrl}/commVonageWebhook`],
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new VoiceGatewayError(`Vonage API error: ${response.status} ${body}`);
      }

      const data = await response.json() as { uuid: string };
      return { vonageSessionId: data.uuid, success: true };
    } catch (err) {
      if (err instanceof VoiceGatewayError) throw err;
      throw new VoiceGatewayError(`Failed to initiate call: ${(err as Error).message}`);
    }
  }

  async endCall(sessionId: string): Promise<void> {
    const response = await fetch(`https://api.nexmo.com/v1/calls/${sessionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`,
      },
      body: JSON.stringify({ action: 'hangup' }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new VoiceGatewayError(`Failed to end call: ${response.status} ${body}`);
    }
  }

  async getRecordingUrl(sessionId: string): Promise<string | null> {
    // Vonage provides recording URL via webhook event — this is a fallback lookup
    console.log(`[VonageVoiceAdapter] Recording lookup for session ${sessionId}`);
    return null;
  }
}
