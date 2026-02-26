import type { ActivityRepository } from '../../domain/ports/driven';

export interface SalesAnalyticsResult {
  totalCalls: number;
  totalDurationSeconds: number;
  avgDurationSeconds: number;
  avgSentimentScore: number | null;
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  recentCalls: Array<{
    id: string;
    contactId: string | null;
    subject: string;
    callDuration: number | null;
    callDirection: string | null;
    sentimentScore: number | null;
    sentimentLabel: string | null;
    createdAt: unknown;
  }>;
}

export class GetSalesAnalyticsHandler {
  constructor(private readonly activityRepo: ActivityRepository) {}

  async execute(): Promise<SalesAnalyticsResult> {
    // Get all voice_call activities (recent 500 for analytics)
    const allActivities = await this.activityRepo.listByType('voice_call', 500);

    const totalCalls = allActivities.length;
    let totalDuration = 0;
    let sentimentSum = 0;
    let sentimentCount = 0;
    const distribution = { positive: 0, neutral: 0, negative: 0 };

    for (const a of allActivities) {
      totalDuration += a.callDuration ?? 0;
      if (a.sentimentScore != null) {
        sentimentSum += a.sentimentScore;
        sentimentCount++;
      }
      if (a.sentimentLabel === 'positive') distribution.positive++;
      else if (a.sentimentLabel === 'negative') distribution.negative++;
      else if (a.sentimentLabel === 'neutral') distribution.neutral++;
    }

    const recentCalls = allActivities.slice(0, 10).map((a) => ({
      id: a.id as string,
      contactId: a.contactId as string | null,
      subject: a.subject,
      callDuration: a.callDuration,
      callDirection: a.callDirection,
      sentimentScore: a.sentimentScore,
      sentimentLabel: a.sentimentLabel,
      createdAt: a.createdAt,
    }));

    return {
      totalCalls,
      totalDurationSeconds: totalDuration,
      avgDurationSeconds: totalCalls > 0 ? Math.round(totalDuration / totalCalls) : 0,
      avgSentimentScore: sentimentCount > 0 ? Math.round(sentimentSum / sentimentCount) : null,
      sentimentDistribution: distribution,
      recentCalls,
    };
  }
}
