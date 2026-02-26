import { describe, it, expect } from 'vitest';
import { createCallSessionId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { CallSession } from '../domain/entities/CallSession';

describe('CallSession', () => {
  const baseParams = {
    id: createCallSessionId('call-001'),
    contactId: createContactId('contact-001'),
    contactName: 'Jan Kowalski',
    contactPhone: '+48600100200',
    direction: 'outbound' as const,
    assignedTo: createUserId('staff-001'),
  };

  describe('create', () => {
    it('creates a ringing outbound call session', () => {
      const session = CallSession.create(baseParams);

      expect(session.id).toBe('call-001');
      expect(session.contactId).toBe('contact-001');
      expect(session.contactName).toBe('Jan Kowalski');
      expect(session.contactPhone).toBe('+48600100200');
      expect(session.direction).toBe('outbound');
      expect(session.status).toBe('ringing');
      expect(session.assignedTo).toBe('staff-001');
      expect(session.durationSeconds).toBeNull();
      expect(session.recordingUrl).toBeNull();
      expect(session.transcriptText).toBeNull();
      expect(session.sentimentScore).toBeNull();
      expect(session.sentimentLabel).toBeNull();
      expect(session.aiCoachingNotes).toBeNull();
      expect(session.endedAt).toBeNull();
    });

    it('emits CALL_INITIATED event', () => {
      const session = CallSession.create(baseParams);
      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.initiated');
    });

    it('supports vonageSessionId', () => {
      const session = CallSession.create({
        ...baseParams,
        vonageSessionId: 'vonage-123',
      });
      expect(session.vonageSessionId).toBe('vonage-123');
    });
  });

  describe('commands', () => {
    it('start() transitions to in_progress', () => {
      const session = CallSession.create(baseParams);
      session.clearDomainEvents();

      session.start();
      expect(session.status).toBe('in_progress');

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.started');
    });

    it('complete() sets status, duration, recording', () => {
      const session = CallSession.create(baseParams);
      session.start();
      session.clearDomainEvents();

      session.complete('https://recording.example.com/r1.mp3', 180);
      expect(session.status).toBe('completed');
      expect(session.durationSeconds).toBe(180);
      expect(session.recordingUrl).toBe('https://recording.example.com/r1.mp3');
      expect(session.endedAt).not.toBeNull();

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.completed');
    });

    it('fail() sets status to failed', () => {
      const session = CallSession.create(baseParams);
      session.clearDomainEvents();

      session.fail();
      expect(session.status).toBe('failed');
      expect(session.endedAt).not.toBeNull();

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.failed');
    });

    it('miss() sets status to missed', () => {
      const session = CallSession.create(baseParams);
      session.clearDomainEvents();

      session.miss();
      expect(session.status).toBe('missed');
      expect(session.endedAt).not.toBeNull();

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.missed');
    });

    it('transcribe() sets transcript text and includes it in event', () => {
      const session = CallSession.create(baseParams);
      session.start();
      session.complete(null, 60);
      session.clearDomainEvents();

      session.transcribe('Klient pytal o plan nawozowy.');
      expect(session.transcriptText).toBe('Klient pytal o plan nawozowy.');

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.transcribed');
      expect((events[0] as any).contactId).toBe('contact-001');
      expect((events[0] as any).transcriptText).toBe('Klient pytal o plan nawozowy.');
    });

    it('analyzeSentiment() sets score, label, coaching notes and includes all in event', () => {
      const session = CallSession.create(baseParams);
      session.start();
      session.complete(null, 120);
      session.transcribe('Dziekuje, swietna obsluga.');
      session.clearDomainEvents();

      session.analyzeSentiment(85, 'positive', 'Klient zadowolony z obslugi.');
      expect(session.sentimentScore).toBe(85);
      expect(session.sentimentLabel).toBe('positive');
      expect(session.aiCoachingNotes).toBe('Klient zadowolony z obslugi.');

      const events = session.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.call.sentiment_analyzed');
      expect((events[0] as any).contactId).toBe('contact-001');
      expect((events[0] as any).sentimentScore).toBe(85);
      expect((events[0] as any).sentimentLabel).toBe('positive');
      expect((events[0] as any).aiCoachingNotes).toBe('Klient zadowolony z obslugi.');
    });

    it('setVonageSessionId() updates session id', () => {
      const session = CallSession.create(baseParams);
      expect(session.vonageSessionId).toBeNull();

      session.setVonageSessionId('vonage-abc-123');
      expect(session.vonageSessionId).toBe('vonage-abc-123');
    });
  });

  describe('reconstitute', () => {
    it('reconstitutes without emitting events', () => {
      const session = CallSession.create(baseParams);
      session.start();
      session.complete('https://r.example.com/1.mp3', 90);
      session.clearDomainEvents();

      const reconstituted = CallSession.reconstitute(session.id, {
        contactId: session.contactId,
        contactName: session.contactName,
        contactPhone: session.contactPhone,
        direction: session.direction,
        status: session.status,
        durationSeconds: session.durationSeconds,
        recordingUrl: session.recordingUrl,
        transcriptText: session.transcriptText,
        sentimentScore: session.sentimentScore,
        sentimentLabel: session.sentimentLabel,
        aiCoachingNotes: session.aiCoachingNotes,
        assignedTo: session.assignedTo,
        vonageSessionId: session.vonageSessionId,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      });

      expect(reconstituted.clearDomainEvents()).toHaveLength(0);
      expect(reconstituted.status).toBe('completed');
      expect(reconstituted.durationSeconds).toBe(90);
    });
  });
});
