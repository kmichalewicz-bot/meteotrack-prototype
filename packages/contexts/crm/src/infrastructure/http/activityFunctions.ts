import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  createActivityId,
  createContactId,
  createCompanyId,
  createDealId,
  createQuoteId,
} from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import { Activity } from '../../domain/entities/Activity';
import type { ActivityType, ActivitySource } from '../../domain/entities/Activity';
import { FirestoreActivityRepository } from '../persistence/FirestoreActivityRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializeActivity(a: Activity) {
  return {
    id: a.id as string,
    type: a.type,
    subject: a.subject,
    body: a.body,
    contactId: a.contactId as string | null,
    companyId: a.companyId as string | null,
    dealId: a.dealId as string | null,
    quoteId: a.quoteId as string | null,
    callDuration: a.callDuration,
    callDirection: a.callDirection,
    createdBy: a.createdBy as string,
    assignedTo: a.assignedTo as string | null,
    dueDate: a.dueDate,
    completedAt: a.completedAt,
    source: a.source,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreateActivity
// ---------------------------------------------------------------------------

export const crmCreateActivity = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.activity.write');
      const db = getDb();

      const data = request.data as {
        type: ActivityType;
        subject: string;
        body: string;
        contactId?: string | null;
        companyId?: string | null;
        dealId?: string | null;
        quoteId?: string | null;
        callDuration?: number | null;
        callDirection?: 'inbound' | 'outbound' | null;
        assignedTo?: string | null;
        dueDate?: Timestamp | null;
        source?: ActivitySource;
      };

      const activityId = createActivityId(crypto.randomUUID());

      const activity = Activity.create({
        id: activityId,
        type: data.type,
        subject: data.subject,
        body: data.body,
        contactId: data.contactId ? createContactId(data.contactId) : null,
        companyId: data.companyId ? createCompanyId(data.companyId) : null,
        dealId: data.dealId ? createDealId(data.dealId) : null,
        quoteId: data.quoteId ? createQuoteId(data.quoteId) : null,
        callDuration: data.callDuration,
        callDirection: data.callDirection,
        createdBy: staffId,
        assignedTo: data.assignedTo
          ? (data.assignedTo as unknown as ReturnType<typeof requireStaffPermission>['userId'])
          : null,
        dueDate: data.dueDate,
        source: data.source,
      });

      const repo = new FirestoreActivityRepository(db);
      await repo.save(activity);

      return { activityId: activityId as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListActivities
// ---------------------------------------------------------------------------

export const crmListActivities = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.activity.read');
      const db = getDb();

      const data = request.data as {
        contactId?: string;
        companyId?: string;
        dealId?: string;
      };

      const repo = new FirestoreActivityRepository(db);

      let activities: ReadonlyArray<Activity>;
      if (data.contactId) {
        activities = await repo.listByContact(createContactId(data.contactId), 50);
      } else if (data.companyId) {
        activities = await repo.listByCompany(createCompanyId(data.companyId), 50);
      } else if (data.dealId) {
        activities = await repo.listByDeal(createDealId(data.dealId), 50);
      } else {
        throw new HttpsError(
          'invalid-argument',
          'At least one of contactId, companyId, or dealId is required',
        );
      }

      return {
        activities: activities.map(serializeActivity),
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
