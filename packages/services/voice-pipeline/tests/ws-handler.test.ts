import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { IncomingMessage } from 'http';
import type { VoicePipelineConfig } from '../src/config';

vi.mock('../src/deepgram-stream', () => ({
  createDeepgramStream: vi.fn().mockReturnValue({
    sendAudio: vi.fn(),
    close: vi.fn(),
  }),
}));

vi.mock('../src/elevenlabs-stream', () => ({
  createElevenLabsStream: vi.fn().mockReturnValue({
    sendText: vi.fn(),
    flush: vi.fn(),
    close: vi.fn(),
  }),
}));

vi.mock('../src/firestore-bridge', () => ({
  publishEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../src/claude-coaching', () => ({
  getCoachingTip: vi.fn().mockResolvedValue(null),
}));

import { handleVonageConnection } from '../src/ws-handler';
import { createDeepgramStream } from '../src/deepgram-stream';
import { createElevenLabsStream } from '../src/elevenlabs-stream';
import { publishEvent } from '../src/firestore-bridge';

function createMockWs() {
  const handlers = new Map<string, Function>();
  return {
    on: vi.fn((event: string, handler: Function) => {
      handlers.set(event, handler);
    }),
    send: vi.fn(),
    readyState: 1,
    OPEN: 1,
    _emit(event: string, ...args: unknown[]) {
      handlers.get(event)?.(...args);
    },
  };
}

const mockConfig: VoicePipelineConfig = {
  port: 8080,
  gcpProject: 'test-project',
  deepgramApiKey: 'test-dg-key',
  elevenLabsApiKey: 'test-el-key',
  anthropicApiKey: 'test-anthropic-key',
  defaultVoiceId: 'test-voice-id',
  defaultLanguage: 'pl',
};

describe('handleVonageConnection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should register message, close, and error handlers', () => {
    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    expect(ws.on).toHaveBeenCalledWith('message', expect.any(Function));
    expect(ws.on).toHaveBeenCalledWith('close', expect.any(Function));
    expect(ws.on).toHaveBeenCalledWith('error', expect.any(Function));
  });

  it('should parse JSON metadata and create Deepgram stream', () => {
    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    const metadata = JSON.stringify({
      uuid: 'call-123',
      'content-type': 'audio/l16;rate=16000',
      headers: { callUuid: 'call-123', contactId: 'contact-1', mode: 'coaching' },
    });

    ws._emit('message', Buffer.from(metadata), false);

    expect(createDeepgramStream).toHaveBeenCalledWith('call-123', ws, mockConfig);
  });

  it('should forward binary audio chunks to Deepgram', () => {
    const mockSendAudio = vi.fn();
    vi.mocked(createDeepgramStream).mockReturnValue({
      sendAudio: mockSendAudio,
      close: vi.fn(),
    });

    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    ws._emit('message', Buffer.from(JSON.stringify({ uuid: 'call-456' })), false);

    const audioChunk = Buffer.alloc(640, 0);
    ws._emit('message', audioChunk, true);

    expect(mockSendAudio).toHaveBeenCalledWith(audioChunk);
  });

  it('should set up ElevenLabs stream in voice_agent mode', () => {
    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    const metadata = JSON.stringify({
      uuid: 'call-789',
      headers: { callUuid: 'call-789', mode: 'voice_agent' },
    });
    ws._emit('message', Buffer.from(metadata), false);

    expect(createElevenLabsStream).toHaveBeenCalledWith(ws, 'test-voice-id', mockConfig);
  });

  it('should NOT set up ElevenLabs stream in coaching mode', () => {
    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    ws._emit('message', Buffer.from(JSON.stringify({
      uuid: 'call-coaching',
      headers: { mode: 'coaching' },
    })), false);

    expect(createElevenLabsStream).not.toHaveBeenCalled();
  });

  it('should clean up on close and publish stream ended event', async () => {
    const mockClose = vi.fn();
    vi.mocked(createDeepgramStream).mockReturnValue({
      sendAudio: vi.fn(),
      close: mockClose,
    });

    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    ws._emit('message', Buffer.from(JSON.stringify({
      uuid: 'call-close',
      headers: { callUuid: 'call-close', contactId: 'c-1', mode: 'coaching' },
    })), false);

    ws._emit('close', 1000, Buffer.from('normal'));

    expect(mockClose).toHaveBeenCalled();

    await vi.waitFor(() => {
      expect(publishEvent).toHaveBeenCalledWith(
        'test-project',
        expect.objectContaining({
          eventType: 'communication.media_stream.ended',
          callUuid: 'call-close',
        }),
      );
    });
  });

  it('should use uuid from meta when headers.callUuid is missing', () => {
    const ws = createMockWs();
    handleVonageConnection(ws as any, {} as IncomingMessage, mockConfig);

    ws._emit('message', Buffer.from(JSON.stringify({ uuid: 'fallback-uuid' })), false);

    expect(createDeepgramStream).toHaveBeenCalledWith('fallback-uuid', ws, mockConfig);
  });
});
