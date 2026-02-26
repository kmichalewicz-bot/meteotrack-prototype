import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { dealsCol } from '../persistence/collections';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// crmGetDashboard
// ---------------------------------------------------------------------------

export const crmGetDashboard = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.dashboard.read');
      const db = getDb();

      const col = dealsCol(db);

      // Fetch all deals to aggregate (in production, use counters or Cloud Scheduler)
      const snapshot = await col.get();

      let totalOpenDeals = 0;
      let totalOpenValue = 0;
      let wonDealsCount = 0;
      let wonDealsValue = 0;
      let lostDealsCount = 0;
      const dealsByStage: Record<string, { count: number; value: number; stageName?: string }> = {};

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
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
