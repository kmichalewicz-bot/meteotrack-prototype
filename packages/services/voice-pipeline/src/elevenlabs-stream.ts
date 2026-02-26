import WebSocket from 'ws';
import type { VoicePipelineConfig } from './config';

export interface ElevenLabsStreamClient {
  sendText(text: string): void;
  flush(): void;
  close(): void;
}

interface ElevenLabsAudioMessage {
  audio?: string;  // base64-encoded PCM
  isFinal?: boolean;
  normalizedAlignment?: unknown;
}

export function createElevenLabsStream(
  vonageWs: WebSocket,
  voiceId: string,
  config: VoicePipelineConfig,
): ElevenLabsStreamClient {
  const elUrl = `wss://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream-input?model_id=eleven_turbo_v2_5&output_format=pcm_16000`;

  const elWs = new WebSocket(elUrl);

  let isOpen = false;
  const pendingTexts: string[] = [];

  elWs.on('open', () => {
    isOpen = true;

    // Send BOS (beginning of stream) with config
    elWs.send(JSON.stringify({
      text: ' ',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
      },
      xi_api_key: config.elevenLabsApiKey,
    }));

    // Flush any pending texts
    for (const text of pendingTexts) {
      elWs.send(JSON.stringify({ text }));
    }
    pendingTexts.length = 0;

    console.log(`[ElevenLabsStream] Connected for voice ${voiceId}`);
  });

  elWs.on('message', (data: Buffer) => {
    try {
      const msg = JSON.parse(data.toString()) as ElevenLabsAudioMessage;

      if (msg.audio) {
        // Decode base64 audio and forward to Vonage WebSocket as binary PCM
        const audioBuffer = Buffer.from(msg.audio, 'base64');
        if (vonageWs.readyState === WebSocket.OPEN) {
          vonageWs.send(audioBuffer);
        }
      }
    } catch (err) {
      console.error('[ElevenLabsStream] Failed to process message:', err);
    }
  });

  elWs.on('error', (err) => {
    console.error('[ElevenLabsStream] Error:', err);
  });

  elWs.on('close', (code, reason) => {
    isOpen = false;
    console.log(`[ElevenLabsStream] Closed: code=${code}, reason=${reason.toString()}`);
  });

  return {
    sendText(text: string): void {
      if (isOpen && elWs.readyState === WebSocket.OPEN) {
        elWs.send(JSON.stringify({ text }));
      } else {
        pendingTexts.push(text);
      }
    },
    flush(): void {
      if (isOpen && elWs.readyState === WebSocket.OPEN) {
        // Send EOS (end of stream) — empty text signals flush
        elWs.send(JSON.stringify({ text: '' }));
      }
    },
    close(): void {
      if (elWs.readyState === WebSocket.OPEN || elWs.readyState === WebSocket.CONNECTING) {
        elWs.close();
      }
    },
  };
}
