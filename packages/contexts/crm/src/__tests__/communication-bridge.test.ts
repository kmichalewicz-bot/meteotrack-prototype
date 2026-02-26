import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createTimestamp, createConversationId } from '@meteotrack/shared-kernel';
import type { ConversationId } from '@meteotrack/shared-kernel';
import { Activity } from '../domain/entities/Activity';
import type { ActivityProps } from '../domain/entities/Activity';
import { Contact } from '../domain/entities/Contact';
import type { ContactProps } from '../domain/entities/Contact';
import { RecordCallActivityHandler } from '../application/commands/RecordCallActivityHandler';
import { UpdateActivityTranscriptHandler } from '../application/commands/UpdateActivityTranscriptHandler';
import { UpdateActivitySentimentHandler } from '../application/commands/UpdateActivitySentimentHandler';
import {
  TEST_ACTIVITY_ID,
  TEST_CONTACT_ID,
  TEST_OWNER_ID,
  makeContactParams,
  NOW,
} from './fixtures';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeVoiceActivity(overrides?: Partial<ActivityProps>): Activity {
  const props: ActivityProps = {
    type: 'voice_call',
    subject: 'Rozmowa telefoniczna — wychodzaca',
    body: '',
    contactId: TEST_CONTACT_ID,
    companyId: null,
    dealId: null,
    quoteId: null,
    callDuration: 180,
    callDirection: 'outbound',
    createdBy: TEST_OWNER_ID,
    assignedTo: TEST_OWNER_ID,
    dueDate: null,
    completedAt: null,
    source: 'system',
    recordingUrl: null,
    transcriptUrl: null,
    sentimentScore: null,
    sentimentLabel: null,
    aiCoachingNotes: null,
    conversationId: 'call-session-001' as unknown as ConversationId,
    channelType: 'phone',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
  return Activity.reconstitute(TEST_ACTIVITY_ID, props);
}

function makeContact(): Contact {
  return Contact.create(makeContactParams());
}

function makeMockPublisher() {
  return { publish: vi.fn(), publishMany: vi.fn() };
}

// ---------------------------------------------------------------------------
// Activity domain methods
// ---------------------------------------------------------------------------

describe('Activity.updateTranscript()', () => {
  it('sets transcriptUrl and emits event', () => {
    const activity = makeVoiceActivity();
    activity.clearDomainEvents();

    activity.updateTranscript('Dzien dobry, tu Jan Kowalski...');

    expect(activity.transcriptUrl).toBe('Dzien dobry, tu Jan Kowalski...');
    const events = activity.domainEvents;
    expect(events).toHaveLength(1);
    expect(events[0].eventType).toBe('crm.activity.transcript_updated');
  });
});

describe('Activity.updateSentiment()', () => {
  it('sets sentimentScore, sentimentLabel, aiCoachingNotes and emits event', () => {
    const activity = makeVoiceActivity();
    activity.clearDomainEvents();

    activity.updateSentiment({
      sentimentScore: 82,
      sentimentLabel: 'positive',
      aiCoachingNotes: 'Swietna rozmowa, klient zainteresowany.',
    });

    expect(activity.sentimentScore).toBe(82);
    expect(activity.sentimentLabel).toBe('positive');
    expect(activity.aiCoachingNotes).toBe('Swietna rozmowa, klient zainteresowany.');
    const events = activity.domainEvents;
    expect(events).toHaveLength(1);
    expect(events[0].eventType).toBe('crm.activity.sentiment_updated');
  });
});

// ---------------------------------------------------------------------------
// Contact domain methods
// ---------------------------------------------------------------------------

describe('Contact.updateCommunicationStats()', () => {
  it('increments call counts and sets lastInteractionAt', () => {
    const contact = makeContact();
    contact.clearDomainEvents();

    expect(contact.totalCallsCount).toBe(0);
    expect(contact.totalCallDurationSeconds).toBe(0);

    contact.updateCommunicationStats({
      callDurationSeconds: 120,
      interactionType: 'voice_call',
    });

    expect(contact.totalCallsCount).toBe(1);
    expect(contact.totalCallDurationSeconds).toBe(120);
    expect(contact.lastInteractionType).toBe('voice_call');
    expect(contact.lastInteractionAt).not.toBeNull();
  });

  it('accumulates across multiple calls', () => {
    const contact = makeContact();

    contact.updateCommunicationStats({ callDurationSeconds: 60, interactionType: 'voice_call' });
    contact.updateCommunicationStats({ callDurationSeconds: 90, interactionType: 'voice_call' });

    expect(contact.totalCallsCount).toBe(2);
    expect(contact.totalCallDurationSeconds).toBe(150);
  });
});

describe('Contact.updateAverageSentiment()', () => {
  it('sets averageSentimentScore', () => {
    const contact = makeContact();
    expect(contact.averageSentimentScore).toBeNull();

    contact.updateAverageSentiment(75);

    expect(contact.averageSentimentScore).toBe(75);
  });
});

// ---------------------------------------------------------------------------
// RecordCallActivityHandler
// ---------------------------------------------------------------------------

describe('RecordCallActivityHandler', () => {
  let mockActivityRepo: ReturnType<typeof makeMockActivityRepo>;
  let mockContactRepo: ReturnType<typeof makeMockContactRepo>;
  let mockPublisher: ReturnType<typeof makeMockPublisher>;

  function makeMockActivityRepo() {
    return {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn(),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
    };
  }

  function makeMockContactRepo() {
    return {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue(makeContact()),
      delete: vi.fn(),
      listByCompany: vi.fn(),
      search: vi.fn(),
    };
  }

  beforeEach(() => {
    mockActivityRepo = makeMockActivityRepo();
    mockContactRepo = makeMockContactRepo();
    mockPublisher = makeMockPublisher();
  });

  it('creates voice_call Activity and updates Contact stats', async () => {
    const handler = new RecordCallActivityHandler(
      mockActivityRepo as any,
      mockContactRepo as any,
      mockPublisher as any,
    );

    await handler.execute({
      callSessionId: 'session-001',
      contactId: 'contact-001',
      direction: 'outbound',
      durationSeconds: 180,
      recordingUrl: 'https://storage.example.com/recording.mp3',
      assignedTo: 'user-owner-001',
    });

    expect(mockActivityRepo.save).toHaveBeenCalledOnce();
    expect(mockPublisher.publishMany).toHaveBeenCalledOnce();
    expect(mockContactRepo.findById).toHaveBeenCalledOnce();
    expect(mockContactRepo.save).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// UpdateActivityTranscriptHandler
// ---------------------------------------------------------------------------

describe('UpdateActivityTranscriptHandler', () => {
  it('updates Activity with transcript text', async () => {
    const activity = makeVoiceActivity();
    const mockActivityRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn().mockResolvedValue(activity),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
    };
    const mockPublisher = makeMockPublisher();

    const handler = new UpdateActivityTranscriptHandler(mockActivityRepo as any, mockPublisher as any);

    await handler.execute({
      callSessionId: 'call-session-001',
      transcriptText: 'Dzien dobry, chcialem zapytac o oferte...',
    });

    expect(activity.transcriptUrl).toBe('Dzien dobry, chcialem zapytac o oferte...');
    expect(mockActivityRepo.save).toHaveBeenCalledOnce();
    expect(mockPublisher.publishMany).toHaveBeenCalledOnce();
  });

  it('skips gracefully when Activity not found', async () => {
    const mockActivityRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn().mockResolvedValue(null),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
    };
    const mockPublisher = makeMockPublisher();

    const handler = new UpdateActivityTranscriptHandler(mockActivityRepo as any, mockPublisher as any);

    await handler.execute({
      callSessionId: 'nonexistent',
      transcriptText: 'text',
    });

    expect(mockActivityRepo.save).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// UpdateActivitySentimentHandler
// ---------------------------------------------------------------------------

describe('UpdateActivitySentimentHandler', () => {
  it('updates Activity sentiment and Contact averageSentiment', async () => {
    const activity = makeVoiceActivity();
    const contact = makeContact();
    const mockActivityRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn().mockResolvedValue(activity),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
    };
    const mockContactRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue(contact),
      delete: vi.fn(),
      listByCompany: vi.fn(),
      search: vi.fn(),
    };
    const mockPublisher = makeMockPublisher();

    const handler = new UpdateActivitySentimentHandler(
      mockActivityRepo as any,
      mockContactRepo as any,
      mockPublisher as any,
    );

    await handler.execute({
      callSessionId: 'call-session-001',
      contactId: 'contact-001',
      sentimentScore: 72,
      sentimentLabel: 'positive',
      aiCoachingNotes: 'Dobra rozmowa',
    });

    expect(activity.sentimentScore).toBe(72);
    expect(activity.sentimentLabel).toBe('positive');
    expect(activity.aiCoachingNotes).toBe('Dobra rozmowa');
    expect(contact.averageSentimentScore).toBe(72);
    expect(mockActivityRepo.save).toHaveBeenCalledOnce();
    expect(mockContactRepo.save).toHaveBeenCalledOnce();
  });
});
