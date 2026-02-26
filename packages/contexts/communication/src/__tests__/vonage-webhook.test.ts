import { describe, it, expect } from 'vitest';
import { createCallSessionId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { CallSession } from '../domain/entities/CallSession';

describe('CallSession status transitions (webhook scenarios)', () => {
  function createTestSession() {
    return CallSession.create({
      id: createCallSessionId('call-w-001'),
      contactId: createContactId('contact-w-001'),
      contactName: 'Test Contact',
      contactPhone: '+48600111222',
      direction: 'outbound',
      assignedTo: createUserId('staff-w-001'),
      vonageSessionId: 'vonage-uuid-123',
    });
  }

  it('answered event transitions ringing → in_progress', () => {
    const session = createTestSession();
    expect(session.status).toBe('ringing');
    session.start();
    expect(session.status).toBe('in_progress');
  });

  it('completed event transitions in_progress → completed with duration and recording', () => {
    const session = createTestSession();
    session.start();
    session.complete('https://recordings.example.com/r1.mp3', 120);
    expect(session.status).toBe('completed');
    expect(session.durationSeconds).toBe(120);
    expect(session.recordingUrl).toBe('https://recordings.example.com/r1.mp3');
    expect(session.endedAt).not.toBeNull();
  });

  it('completed event works without recording URL', () => {
    const session = createTestSession();
    session.start();
    session.complete(null, 45);
    expect(session.status).toBe('completed');
    expect(session.durationSeconds).toBe(45);
    expect(session.recordingUrl).toBeNull();
  });

  it('failed event transitions to failed', () => {
    const session = createTestSession();
    session.fail();
    expect(session.status).toBe('failed');
    expect(session.endedAt).not.toBeNull();
  });

  it('miss event transitions to missed (timeout/unanswered)', () => {
    const session = createTestSession();
    session.miss();
    expect(session.status).toBe('missed');
    expect(session.endedAt).not.toBeNull();
  });

  it('vonageSessionId is preserved through create', () => {
    const session = createTestSession();
    expect(session.vonageSessionId).toBe('vonage-uuid-123');
  });

  it('findByVonageSessionId scenario: session can be looked up by vonageSessionId', () => {
    const session = createTestSession();
    session.setVonageSessionId('vonage-new-uuid');
    expect(session.vonageSessionId).toBe('vonage-new-uuid');
  });
});
