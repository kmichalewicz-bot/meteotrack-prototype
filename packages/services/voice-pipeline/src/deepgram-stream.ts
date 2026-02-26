import WebSocket from 'ws';
import type { VoicePipelineConfig } from './config';
import { getCoachingTip } from './claude-coaching';
import { publishEvent } from './firestore-bridge';

export interface DeepgramStreamClient {
  sendAudio(chunk: Buffer): void;
  close(): void;
}

interface DeepgramResult {
  is_final: boolean;
  speech_final: boolean;
  channel: {
    alternatives: Array<{
      transcript: string;
      confidence: number;
    }>;
  };
}

export function createDeepgramStream(
  callUuid: string,
  vonageWs: WebSocket,
  config: VoicePipelineConfig,
): DeepgramStreamClient {
  const dgUrl = new URL('wss://api.deepgram.com/v1/listen');
  dgUrl.searchParams.set('model', 'nova-2');
  dgUrl.searchParams.set('language', config.defaultLanguage);
  dgUrl.searchParams.set('punctuate', 'true');
  dgUrl.searchParams.set('diarize', 'true');
  dgUrl.searchParams.set('interim_results', 'true');
  dgUrl.searchParams.set('encoding', 'linear16');
  dgUrl.searchParams.set('sample_rate', '16000');

  const dgWs = new WebSocket(dgUrl.toString(), {
    headers: { Authorization: `Token ${config.deepgramApiKey}` },
  });

  let isOpen = false;
  const pendingChunks: Buffer[] = [];

  dgWs.on('open', () => {
    isOpen = true;
    // Flush any buffered audio chunks
    for (const chunk of pendingChunks) {
      dgWs.send(chunk);
    }
    pendingChunks.length = 0;
    console.log(`[DeepgramStream] Connected for call ${callUuid}`);
  });

  dgWs.on('message', (data: Buffer) => {
    try {
      const result = JSON.parse(data.toString()) as DeepgramResult;
      const transcript = result.channel?.alternatives?.[0]?.transcript;

      if (!transcript) return;

      if (result.is_final && transcript.trim()) {
        console.log(`[DeepgramStream] Final transcript (${callUuid}): ${transcript}`);

        // Publish interim transcript event
        publishEvent(config.gcpProject, {
          eventType: 'communication.transcript.interim',
          callUuid,
          transcript,
          isFinal: true,
          confidence: result.channel.alternatives[0].confidence,
          timestamp: new Date().toISOString(),
        }).catch((err) => console.error('[DeepgramStream] Failed to publish transcript:', err));

        // Get coaching tip asynchronously (fire-and-forget)
        getCoachingTip(transcript, { callUuid }, config)
          .then((tip) => {
            if (tip) {
              publishEvent(config.gcpProject, {
                eventType: 'communication.coaching.tip_generated',
                callUuid,
                transcript,
                coachingTip: tip,
                timestamp: new Date().toISOString(),
              }).catch((err) => console.error('[DeepgramStream] Failed to publish coaching tip:', err));
            }
          })
          .catch((err) => console.error('[DeepgramStream] Coaching error:', err));
      }
    } catch (err) {
      console.error('[DeepgramStream] Failed to parse Deepgram response:', err);
    }
  });

  dgWs.on('error', (err) => {
    console.error(`[DeepgramStream] Error for call ${callUuid}:`, err);
  });

  dgWs.on('close', (code, reason) => {
    isOpen = false;
    console.log(`[DeepgramStream] Closed for call ${callUuid}: code=${code}, reason=${reason.toString()}`);
  });

  return {
    sendAudio(chunk: Buffer): void {
      if (isOpen && dgWs.readyState === WebSocket.OPEN) {
        dgWs.send(chunk);
      } else {
        pendingChunks.push(chunk);
      }
    },
    close(): void {
      if (dgWs.readyState === WebSocket.OPEN || dgWs.readyState === WebSocket.CONNECTING) {
        // Send close signal to Deepgram (empty byte buffer)
        dgWs.send(Buffer.alloc(0));
        dgWs.close();
      }
    },
  };
}
