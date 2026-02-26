import { describe, it, expect } from 'vitest';
import { Activity } from '../domain/entities/Activity';
import {
  TEST_ACTIVITY_ID,
  TEST_CONTACT_ID,
  TEST_COMPANY_ID,
  TEST_DEAL_ID,
  TEST_OWNER_ID,
  TEST_USER_ID,
} from './fixtures';
import { createUserId } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createMinimalActivity(overrides?: Record<string, unknown>) {
  return Activity.create({
    id: TEST_ACTIVITY_ID,
    type: 'note',
    subject: 'Notatka z rozmowy',
    body: 'Klient zainteresowany monitoringiem na 200ha',
    createdBy: TEST_OWNER_ID,
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Activity', () => {
  // -----------------------------------------------------------------------
  // create()
  // -----------------------------------------------------------------------

  describe('create()', () => {
    it('sets defaults when created with minimal params', () => {
      const activity = createMinimalActivity();

      expect(activity.id).toBe(TEST_ACTIVITY_ID);
      expect(activity.type).toBe('note');
      expect(activity.subject).toBe('Notatka z rozmowy');
      expect(activity.body).toBe('Klient zainteresowany monitoringiem na 200ha');
      expect(activity.createdBy).toBe(TEST_OWNER_ID);

      // defaults
      expect(activity.contactId).toBeNull();
      expect(activity.companyId).toBeNull();
      expect(activity.dealId).toBeNull();
      expect(activity.quoteId).toBeNull();
      expect(activity.callDuration).toBeNull();
      expect(activity.callDirection).toBeNull();
      expect(activity.assignedTo).toBeNull();
      expect(activity.dueDate).toBeNull();
      expect(activity.completedAt).toBeNull();
      expect(activity.source).toBe('manual');
    });

    it('creates a call activity with callDuration and callDirection', () => {
      const activity = createMinimalActivity({
        type: 'call',
        subject: 'Rozmowa telefoniczna',
        callDuration: 320,
        callDirection: 'outbound',
      });

      expect(activity.type).toBe('call');
      expect(activity.callDuration).toBe(320);
      expect(activity.callDirection).toBe('outbound');
    });

    it('links to contact, company, and deal', () => {
      const activity = createMinimalActivity({
        contactId: TEST_CONTACT_ID,
        companyId: TEST_COMPANY_ID,
        dealId: TEST_DEAL_ID,
      });

      expect(activity.contactId).toBe(TEST_CONTACT_ID);
      expect(activity.companyId).toBe(TEST_COMPANY_ID);
      expect(activity.dealId).toBe(TEST_DEAL_ID);
    });

    it('emits a crm.activity.created domain event', () => {
      const activity = createMinimalActivity({
        contactId: TEST_CONTACT_ID,
        companyId: TEST_COMPANY_ID,
        dealId: TEST_DEAL_ID,
      });
      const events = activity.domainEvents;

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.activity.created',
        aggregateType: 'Activity',
        activityId: TEST_ACTIVITY_ID,
        type: 'note',
        subject: 'Notatka z rozmowy',
        contactId: TEST_CONTACT_ID,
        companyId: TEST_COMPANY_ID,
        dealId: TEST_DEAL_ID,
      });
    });
  });

  // -----------------------------------------------------------------------
  // complete()
  // -----------------------------------------------------------------------

  describe('complete()', () => {
    it('sets completedAt to now and emits event', () => {
      const activity = createMinimalActivity();
      expect(activity.completedAt).toBeNull();

      const before = Date.now();
      activity.clearDomainEvents();
      activity.complete();
      const after = Date.now();

      expect(activity.completedAt).not.toBeNull();
      // completedAt should be a reasonable timestamp (within the execution window)
      const completedMs =
        activity.completedAt!.seconds * 1000 +
        activity.completedAt!.nanoseconds / 1_000_000;
      expect(completedMs).toBeGreaterThanOrEqual(before);
      expect(completedMs).toBeLessThanOrEqual(after);

      const events = activity.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.activity.completed',
        activityId: TEST_ACTIVITY_ID,
        type: 'note',
      });
    });
  });

  // -----------------------------------------------------------------------
  // assignTo()
  // -----------------------------------------------------------------------

  describe('assignTo()', () => {
    it('sets assignedTo and emits event', () => {
      const activity = createMinimalActivity();
      expect(activity.assignedTo).toBeNull();
      activity.clearDomainEvents();

      const newAssignee = createUserId('user-assignee-99');
      activity.assignTo(newAssignee);

      expect(activity.assignedTo).toBe(newAssignee);

      const events = activity.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.activity.assigned',
        activityId: TEST_ACTIVITY_ID,
        assignedTo: newAssignee,
      });
    });
  });

  // -----------------------------------------------------------------------
  // reconstitute()
  // -----------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('restores entity from persisted props without emitting events', () => {
      const original = createMinimalActivity();
      const snapshot = {
        type: original.type,
        subject: original.subject,
        body: original.body,
        contactId: original.contactId,
        companyId: original.companyId,
        dealId: original.dealId,
        quoteId: original.quoteId,
        callDuration: original.callDuration,
        callDirection: original.callDirection,
        createdBy: original.createdBy,
        assignedTo: original.assignedTo,
        dueDate: original.dueDate,
        completedAt: original.completedAt,
        source: original.source,
        recordingUrl: null,
        transcriptUrl: null,
        sentimentScore: null,
        sentimentLabel: null,
        aiCoachingNotes: null,
        conversationId: null,
        channelType: null,
        createdAt: original.createdAt,
        updatedAt: original.updatedAt,
      } as const;

      const restored = Activity.reconstitute(TEST_ACTIVITY_ID, snapshot);

      expect(restored.id).toBe(TEST_ACTIVITY_ID);
      expect(restored.type).toBe('note');
      expect(restored.subject).toBe('Notatka z rozmowy');
      expect(restored.domainEvents).toHaveLength(0);
    });
  });
});
