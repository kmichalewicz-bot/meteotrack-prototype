import { describe, it, expect, vi } from 'vitest';
import { StubSentimentAnalyzer } from '../infrastructure/external/StubSentimentAnalyzer';
import { AnalyzeCallSentimentHandler } from '../application/commands/AnalyzeCallSentimentHandler';
import { createCallSessionId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { CallSession } from '../domain/entities/CallSession';

describe('StubSentimentAnalyzer', () => {
  it('returns positive for transcript with positive keywords', async () => {
    const analyzer = new StubSentimentAnalyzer();
    const result = await analyzer.analyze('Dziekuje bardzo, to swietnie super', { contactName: 'Jan' });
    expect(result.score).toBeGreaterThanOrEqual(65);
    expect(result.label).toBe('positive');
    expect(result.coachingNotes).toContain('Stub');
    expect(result.summary).toContain('Jan');
  });

  it('returns negative for transcript with negative keywords', async () => {
    const analyzer = new StubSentimentAnalyzer();
    const result = await analyzer.analyze('Mam problem, nie jestem zadowolony, reklamacja');
    expect(result.score).toBeLessThanOrEqual(35);
    expect(result.label).toBe('negative');
  });

  it('returns neutral for balanced transcript', async () => {
    const analyzer = new StubSentimentAnalyzer();
    const result = await analyzer.analyze('Chcialem zapytac o oferte na nawoz');
    expect(result.label).toBe('neutral');
  });
});

describe('AnalyzeCallSentimentHandler', () => {
  it('uses injected SentimentAnalyzer and saves result', async () => {
    const session = CallSession.create({
      id: createCallSessionId('call-001'),
      contactId: createContactId('c-001'),
      contactName: 'Jan Kowalski',
      contactPhone: '+48600100200',
      direction: 'outbound',
      assignedTo: createUserId('staff-001'),
    });
    session.start();
    session.complete(null, 60);
    session.transcribe('Dziekuje za oferte, swietna obsluga.');
    session.clearDomainEvents();

    const mockRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue(session),
      findByVonageSessionId: vi.fn(),
      listByContact: vi.fn(),
      listByAgent: vi.fn(),
      listRecent: vi.fn(),
    };

    const mockAnalyzer = {
      analyze: vi.fn().mockResolvedValue({
        score: 85,
        label: 'positive' as const,
        coachingNotes: 'Swietna rozmowa.',
        summary: 'Klient zadowolony.',
      }),
    };

    const mockPublisher = { publish: vi.fn(), publishMany: vi.fn() };

    const handler = new AnalyzeCallSentimentHandler(
      mockRepo as any,
      mockAnalyzer,
      mockPublisher as any,
    );

    await handler.execute({ callSessionId: 'call-001' });

    expect(mockAnalyzer.analyze).toHaveBeenCalledWith(
      'Dziekuje za oferte, swietna obsluga.',
      { contactName: 'Jan Kowalski', direction: 'outbound' },
    );
    expect(session.sentimentScore).toBe(85);
    expect(session.sentimentLabel).toBe('positive');
    expect(session.aiCoachingNotes).toBe('Swietna rozmowa.');
    expect(mockRepo.save).toHaveBeenCalledOnce();
    expect(mockPublisher.publishMany).toHaveBeenCalledOnce();
  });

  it('throws when no transcript is available', async () => {
    const session = CallSession.create({
      id: createCallSessionId('call-002'),
      contactId: createContactId('c-002'),
      contactName: 'Anna Nowak',
      contactPhone: '+48600100300',
      direction: 'inbound',
      assignedTo: createUserId('staff-002'),
    });
    session.clearDomainEvents();

    const mockRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue(session),
      findByVonageSessionId: vi.fn(),
      listByContact: vi.fn(),
      listByAgent: vi.fn(),
      listRecent: vi.fn(),
    };

    const mockAnalyzer = { analyze: vi.fn() };
    const mockPublisher = { publish: vi.fn(), publishMany: vi.fn() };

    const handler = new AnalyzeCallSentimentHandler(
      mockRepo as any,
      mockAnalyzer,
      mockPublisher as any,
    );

    await expect(handler.execute({ callSessionId: 'call-002' }))
      .rejects.toThrow('No transcript available');
    expect(mockAnalyzer.analyze).not.toHaveBeenCalled();
  });
});
