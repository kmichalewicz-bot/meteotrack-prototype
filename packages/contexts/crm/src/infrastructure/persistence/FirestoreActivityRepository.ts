import type { Firestore } from 'firebase-admin/firestore';
import type { ActivityId, ContactId, CompanyId, ConversationId, DealId, QuoteId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import {
  createActivityId,
  createContactId,
  createCompanyId,
  createConversationId,
  createDealId,
  createQuoteId,
  createUserId,
} from '@meteotrack/shared-kernel';
import { Activity } from '../../domain/entities/Activity';
import type { ActivityProps, ActivityType, ActivitySource, SentimentLabel, ChannelType } from '../../domain/entities/Activity';
import { activitiesCol, activityDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore document shape
// ---------------------------------------------------------------------------

interface ActivityDocument {
  type: string;
  subject: string;
  body: string;
  contactId: string | null;
  companyId: string | null;
  dealId: string | null;
  quoteId: string | null;
  callDuration: number | null;
  callDirection: string | null;
  createdBy: string;
  assignedTo: string | null;
  dueDate: { seconds: number; nanoseconds: number } | null;
  completedAt: { seconds: number; nanoseconds: number } | null;
  source: string;
  recordingUrl?: string | null;
  transcriptUrl?: string | null;
  sentimentScore?: number | null;
  sentimentLabel?: string | null;
  aiCoachingNotes?: string | null;
  conversationId?: string | null;
  channelType?: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function toDocument(activity: Activity): ActivityDocument {
  return {
    type: activity.type,
    subject: activity.subject,
    body: activity.body,
    contactId: activity.contactId as string | null,
    companyId: activity.companyId as string | null,
    dealId: activity.dealId as string | null,
    quoteId: activity.quoteId as string | null,
    callDuration: activity.callDuration,
    callDirection: activity.callDirection,
    createdBy: activity.createdBy as string,
    assignedTo: activity.assignedTo as string | null,
    dueDate: activity.dueDate as { seconds: number; nanoseconds: number } | null,
    completedAt: activity.completedAt as { seconds: number; nanoseconds: number } | null,
    source: activity.source,
    recordingUrl: activity.recordingUrl,
    transcriptUrl: activity.transcriptUrl,
    sentimentScore: activity.sentimentScore,
    sentimentLabel: activity.sentimentLabel,
    aiCoachingNotes: activity.aiCoachingNotes,
    conversationId: activity.conversationId as string | null,
    channelType: activity.channelType,
    createdAt: activity.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: activity.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: ActivityDocument): Activity {
  const props: ActivityProps = {
    type: (data.type ?? 'note') as ActivityType,
    subject: data.subject,
    body: data.body ?? '',
    contactId: data.contactId ? createContactId(data.contactId) : null,
    companyId: data.companyId ? createCompanyId(data.companyId) : null,
    dealId: data.dealId ? createDealId(data.dealId) : null,
    quoteId: data.quoteId ? createQuoteId(data.quoteId) : null,
    callDuration: data.callDuration ?? null,
    callDirection: (data.callDirection as 'inbound' | 'outbound' | null) ?? null,
    createdBy: createUserId(data.createdBy),
    assignedTo: data.assignedTo ? createUserId(data.assignedTo) : null,
    dueDate: data.dueDate as Timestamp | null,
    completedAt: data.completedAt as Timestamp | null,
    source: (data.source ?? 'manual') as ActivitySource,
    recordingUrl: data.recordingUrl ?? null,
    transcriptUrl: data.transcriptUrl ?? null,
    sentimentScore: data.sentimentScore ?? null,
    sentimentLabel: (data.sentimentLabel as SentimentLabel) ?? null,
    aiCoachingNotes: data.aiCoachingNotes ?? null,
    conversationId: data.conversationId ? createConversationId(data.conversationId) : null,
    channelType: (data.channelType as ChannelType) ?? null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };

  return Activity.reconstitute(createActivityId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreActivityRepository {
  constructor(private readonly db: Firestore) {}

  async save(activity: Activity): Promise<void> {
    const ref = activityDoc(this.db, activity.id as string);
    await ref.set(toDocument(activity), { merge: true });
  }

  async findById(id: ActivityId): Promise<Activity | null> {
    const snap = await activityDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as ActivityDocument);
  }

  async findByConversationId(conversationId: ConversationId): Promise<Activity | null> {
    const snap = await activitiesCol(this.db)
      .where('conversationId', '==', conversationId as string)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as ActivityDocument);
  }

  async listByContact(contactId: ContactId, limit: number): Promise<Activity[]> {
    const snap = await activitiesCol(this.db)
      .where('contactId', '==', contactId as string)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as ActivityDocument));
  }

  async listByCompany(companyId: CompanyId, limit: number): Promise<Activity[]> {
    const snap = await activitiesCol(this.db)
      .where('companyId', '==', companyId as string)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as ActivityDocument));
  }

  async listByDeal(dealId: DealId, limit: number): Promise<Activity[]> {
    const snap = await activitiesCol(this.db)
      .where('dealId', '==', dealId as string)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as ActivityDocument));
  }

  async listByType(type: string, limit: number): Promise<Activity[]> {
    const snap = await activitiesCol(this.db)
      .where('type', '==', type)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as ActivityDocument));
  }
}
