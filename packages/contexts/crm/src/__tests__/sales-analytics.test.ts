import { describe, it, expect, vi } from 'vitest';
import { GetSalesAnalyticsHandler } from '../application/queries/GetSalesAnalyticsHandler';
import { Activity } from '../domain/entities/Activity';
import type { ActivityProps } from '../domain/entities/Activity';
import { createTimestamp } from '@meteotrack/shared-kernel';
import { TEST_ACTIVITY_ID, TEST_CONTACT_ID, TEST_OWNER_ID, NOW } from './fixtures';

function makeVoiceActivity(overrides?: Partial<ActivityProps>): Activity {
  const props: ActivityProps = {
    type: 'voice_call',
    subject: 'Rozmowa telefoniczna',
    body: '',
    contactId: TEST_CONTACT_ID,
    companyId: null,
    dealId: null,
    quoteId: null,
    callDuration: 120,
    callDirection: 'outbound',
    createdBy: TEST_OWNER_ID,
    assignedTo: TEST_OWNER_ID,
    dueDate: null,
    completedAt: null,
    source: 'system',
    recordingUrl: null,
    transcriptUrl: null,
    sentimentScore: 75,
    sentimentLabel: 'positive',
    aiCoachingNotes: null,
    conversationId: null,
    channelType: 'phone',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
  return Activity.reconstitute(TEST_ACTIVITY_ID, props);
}

describe('GetSalesAnalyticsHandler', () => {
  it('computes analytics from voice_call activities', async () => {
    const activities = [
      makeVoiceActivity({ callDuration: 120, sentimentScore: 80, sentimentLabel: 'positive' }),
      makeVoiceActivity({ callDuration: 60, sentimentScore: 40, sentimentLabel: 'neutral' }),
      makeVoiceActivity({ callDuration: 180, sentimentScore: 20, sentimentLabel: 'negative' }),
    ];

    const mockRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn(),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
      listByType: vi.fn().mockResolvedValue(activities),
    };

    const handler = new GetSalesAnalyticsHandler(mockRepo as any);
    const result = await handler.execute();

    expect(result.totalCalls).toBe(3);
    expect(result.totalDurationSeconds).toBe(360);
    expect(result.avgDurationSeconds).toBe(120);
    expect(result.avgSentimentScore).toBe(47); // (80+40+20)/3 rounded
    expect(result.sentimentDistribution).toEqual({ positive: 1, neutral: 1, negative: 1 });
    expect(result.recentCalls).toHaveLength(3);
  });

  it('handles empty activities list', async () => {
    const mockRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn(),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
      listByType: vi.fn().mockResolvedValue([]),
    };

    const handler = new GetSalesAnalyticsHandler(mockRepo as any);
    const result = await handler.execute();

    expect(result.totalCalls).toBe(0);
    expect(result.totalDurationSeconds).toBe(0);
    expect(result.avgDurationSeconds).toBe(0);
    expect(result.avgSentimentScore).toBeNull();
    expect(result.sentimentDistribution).toEqual({ positive: 0, neutral: 0, negative: 0 });
    expect(result.recentCalls).toHaveLength(0);
  });

  it('only counts activities with sentimentScore for average', async () => {
    const activities = [
      makeVoiceActivity({ sentimentScore: 80, sentimentLabel: 'positive' }),
      makeVoiceActivity({ sentimentScore: null, sentimentLabel: null }),
    ];

    const mockRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConversationId: vi.fn(),
      listByContact: vi.fn(),
      listByCompany: vi.fn(),
      listByDeal: vi.fn(),
      listByType: vi.fn().mockResolvedValue(activities),
    };

    const handler = new GetSalesAnalyticsHandler(mockRepo as any);
    const result = await handler.execute();

    expect(result.avgSentimentScore).toBe(80);
    expect(result.sentimentDistribution.positive).toBe(1);
  });
});
