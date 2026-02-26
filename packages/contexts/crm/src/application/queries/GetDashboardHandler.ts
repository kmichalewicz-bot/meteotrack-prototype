import type { Firestore } from 'firebase-admin/firestore';
import { dealsCol, quotesCol } from '../../infrastructure/persistence/collections';

export interface GetDashboardQuery {
  // Empty for now - no filters
}

export interface DealsByStageStats {
  stageId: string;
  count: number;
  value: number;
}

export interface GetDashboardResult {
  totalOpenDeals: number;
  totalOpenValue: number;
  wonDealsCount: number;
  wonDealsValue: number;
  lostDealsCount: number;
  totalDeals: number;
  dealsByStage: DealsByStageStats[];
  quoteStats: {
    totalQuotes: number;
    draftCount: number;
    sentCount: number;
    acceptedCount: number;
    rejectedCount: number;
    acceptanceRate: number;
    totalAcceptedValue: number;
  };
  topConsultants: Array<{
    userId: string;
    userName: string;
    acceptedQuotes: number;
    totalRevenue: number;
  }>;
  offerTrend: Array<{
    month: string;
    created: number;
    accepted: number;
    value: number;
  }>;
  productCategoryBreakdown: Array<{
    category: string;
    count: number;
    revenue: number;
  }>;
}

/**
 * GetDashboardHandler aggregates deal statistics directly from Firestore.
 * NOTE: In production, this should use pre-computed counters or Cloud Scheduler
 * to avoid scanning all deals on every request.
 */
export class GetDashboardHandler {
  constructor(private readonly db: Firestore) {}

  async execute(_query: GetDashboardQuery): Promise<GetDashboardResult> {
    const col = dealsCol(this.db);
    const snapshot = await col.get();

    let totalOpenDeals = 0;
    let totalOpenValue = 0;
    let wonDealsCount = 0;
    let wonDealsValue = 0;
    let lostDealsCount = 0;
    const dealsByStage: Record<string, { count: number; value: number }> = {};

    for (const doc of snapshot.docs) {
      const data = doc.data();
      const status = data.status as string;
      const value = (data.value as number) ?? 0;
      const stageId = data.stageId as string;

      if (status === 'open') {
        totalOpenDeals++;
        totalOpenValue += value;

        if (!dealsByStage[stageId]) {
          dealsByStage[stageId] = { count: 0, value: 0 };
        }
        dealsByStage[stageId].count++;
        dealsByStage[stageId].value += value;
      } else if (status === 'won') {
        wonDealsCount++;
        wonDealsValue += value;
      } else if (status === 'lost') {
        lostDealsCount++;
      }
    }

    // -----------------------------------------------------------------
    // Quotes aggregation
    // -----------------------------------------------------------------
    const quotesSnap = await quotesCol(this.db).get();

    let draftCount = 0;
    let sentCount = 0;
    let acceptedCount = 0;
    let rejectedCount = 0;
    let totalAcceptedValue = 0;

    // topConsultants accumulator: ownerId -> { acceptedQuotes, totalRevenue }
    const consultantMap: Record<string, { acceptedQuotes: number; totalRevenue: number }> = {};

    // offerTrend accumulator: "YYYY-MM" -> { created, accepted, value }
    const trendMap: Record<string, { created: number; accepted: number; value: number }> = {};

    // productCategoryBreakdown accumulator: category -> { count, revenue }
    const categoryMap: Record<string, { count: number; revenue: number }> = {};

    for (const doc of quotesSnap.docs) {
      const q = doc.data();
      const status = q.status as string;
      const gross = (q.totalGross as number) ?? 0;
      const ownerId = (q.ownerId as string) ?? 'unknown';

      // --- count by status ---
      switch (status) {
        case 'draft':
          draftCount++;
          break;
        case 'sent':
        case 'viewed':
          sentCount++;
          break;
        case 'accepted':
          acceptedCount++;
          totalAcceptedValue += gross;
          break;
        case 'rejected':
          rejectedCount++;
          break;
        // expired and superseded are not counted in the main buckets
      }

      // --- topConsultants (accepted quotes only) ---
      if (status === 'accepted') {
        if (!consultantMap[ownerId]) {
          consultantMap[ownerId] = { acceptedQuotes: 0, totalRevenue: 0 };
        }
        consultantMap[ownerId].acceptedQuotes++;
        consultantMap[ownerId].totalRevenue += gross;
      }

      // --- offerTrend by createdAt month ---
      const createdAt = q.createdAt;
      let monthKey = 'unknown';
      if (createdAt) {
        // Firestore Timestamp has toDate(), plain object has _seconds
        const date: Date =
          typeof createdAt.toDate === 'function'
            ? createdAt.toDate()
            : new Date((createdAt._seconds ?? 0) * 1000);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        monthKey = `${yyyy}-${mm}`;
      }

      if (!trendMap[monthKey]) {
        trendMap[monthKey] = { created: 0, accepted: 0, value: 0 };
      }
      trendMap[monthKey].created++;
      if (status === 'accepted') {
        trendMap[monthKey].accepted++;
        trendMap[monthKey].value += gross;
      }

      // --- productCategoryBreakdown from fieldScopes ---
      const fieldScopes = (q.fieldScopes as Array<Record<string, unknown>>) ?? [];
      for (const scope of fieldScopes) {
        const zones = (scope.zones as Array<Record<string, unknown>>) ?? [];
        for (const zone of zones) {
          const products = (zone.products as Array<Record<string, unknown>>) ?? [];
          for (const product of products) {
            const category =
              (product.serviceType as string) ??
              (product.category as string) ??
              'uncategorized';
            const lineGross = (product.lineGross as number) ?? 0;

            if (!categoryMap[category]) {
              categoryMap[category] = { count: 0, revenue: 0 };
            }
            categoryMap[category].count++;
            categoryMap[category].revenue += lineGross;
          }
        }
      }
    }

    const decisions = acceptedCount + rejectedCount;
    const acceptanceRate = decisions > 0 ? (acceptedCount / decisions) * 100 : 0;

    const topConsultants = Object.entries(consultantMap)
      .map(([userId, stats]) => ({
        userId,
        userName: userId, // placeholder - frontend can resolve display names
        acceptedQuotes: stats.acceptedQuotes,
        totalRevenue: stats.totalRevenue,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    const offerTrend = Object.entries(trendMap)
      .map(([month, stats]) => ({
        month,
        created: stats.created,
        accepted: stats.accepted,
        value: stats.value,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    const productCategoryBreakdown = Object.entries(categoryMap)
      .map(([category, stats]) => ({
        category,
        count: stats.count,
        revenue: stats.revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    return {
      totalOpenDeals,
      totalOpenValue,
      wonDealsCount,
      wonDealsValue,
      lostDealsCount,
      totalDeals: snapshot.size,
      dealsByStage: Object.entries(dealsByStage).map(([stageId, stats]) => ({
        stageId,
        count: stats.count,
        value: stats.value,
      })),
      quoteStats: {
        totalQuotes: quotesSnap.size,
        draftCount,
        sentCount,
        acceptedCount,
        rejectedCount,
        acceptanceRate,
        totalAcceptedValue,
      },
      topConsultants,
      offerTrend,
      productCategoryBreakdown,
    };
  }
}
