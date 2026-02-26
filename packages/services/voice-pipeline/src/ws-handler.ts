import type { IncomingMessage } from 'http';
import type WebSocket from 'ws';
import type { VoicePipelineConfig } from './config';
import { createDeepgramStream, type DeepgramStreamClient } from './deepgram-stream';
import { createElevenLabsStream, type ElevenLabsStreamClient } from './elevenlabs-stream';
import { publishEvent } from './firestore-bridge';

interface VonageMediaMetadata {
  uuid: string;
  'content-type'?: string;
  headers?: {
    callUuid?: string;
    contactId?: string;
    mode?: 'coaching' | 'voice_agent';
  };
}

interface ConnectionState {
  callUuid: string;
  contactId: string;
  mode: 'coaching' | 'voice_agent';
  deepgramStream: DeepgramStreamClient | null;
  elevenLabsStream: ElevenLabsStreamClient | null;
  transcriptParts: string[];
  startedAt: number;
}

export function handleVonageConnection(
  ws: WebSocket,
  _req: IncomingMessage,
  config: VoicePipelineConfig,
): void {
  let state: ConnectionState | null = null;

  ws.on('message', (data: Buffer, isBinary: boolean) => {
    if (!isBinary) {
      // First message from Vonage is JSON metadata
      try {
        const meta = JSON.parse(data.toString()) as VonageMediaMetadata;
        const callUuid = meta.headers?.callUuid ?? meta.uuid;
        const contactId = meta.headers?.contactId ?? 'unknown';
        const mode = meta.headers?.mode ?? 'coaching';

        console.log(`[WsHandler] Call connected: uuid=${callUuid}, mode=${mode}, contactId=${contactId}`);

        const deepgramStream = createDeepgramStream(callUuid, ws, config);
        const elevenLabsStream = mode === 'voice_agent'
          ? createElevenLabsStream(ws, config.defaultVoiceId, config)
          : null;

        state = {
          callUuid,
          contactId,
          mode,
          deepgramStream,
          elevenLabsStream,
          transcriptParts: [],
          startedAt: Date.now(),
        };

        publishEvent(config.gcpProject, {
          eventType: 'communication.media_stream.started',
          callUuid,
          contactId,
          mode,
          timestamp: new Date().toISOString(),
        }).catch((err: unknown) => console.error('[WsHandler] Failed to publish start event:', err));
      } catch (err) {
        console.error('[WsHandler] Failed to parse metadata:', err);
      }
      return;
    }

    // Binary audio chunk from Vonage (PCM 16kHz, 20ms frames)
    if (state?.deepgramStream) {
      state.deepgramStream.sendAudio(data);
    }
  });

  ws.on('close', (code: number, reason: Buffer) => {
    console.log(`[WsHandler] Connection closed: code=${code}, reason=${reason.toString()}`);

    if (state) {
      state.deepgramStream?.close();
      state.elevenLabsStream?.close();

      const durationMs = Date.now() - state.startedAt;
      const fullTranscript = state.transcriptParts.join(' ');

      publishEvent(config.gcpProject, {
        eventType: 'communication.media_stream.ended',
        callUuid: state.callUuid,
        contactId: state.contactId,
        mode: state.mode,
        durationMs,
        finalTranscript: fullTranscript,
        timestamp: new Date().toISOString(),
      }).catch((err: unknown) => console.error('[WsHandler] Failed to publish end event:', err));
    }

    state = null;
  });

  ws.on('error', (err: Error) => {
    console.error('[WsHandler] WebSocket error:', err);
  });
}
