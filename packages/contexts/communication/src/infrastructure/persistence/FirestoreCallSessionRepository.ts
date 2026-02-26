import type { Firestore } from 'firebase-admin/firestore';
import type { CallSessionId, ContactId, UserId } from '@meteotrack/shared-kernel';
import { createCallSessionId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { CallSession } from '../../domain/entities/CallSession';
import type { CallSessionProps } from '../../domain/entities/CallSession';
import type { CallSessionRepository } from '../../domain/ports/driven';
import type { CallDirection, CallStatus, SentimentLabel } from '../../domain/value-objects';
import { callSessionsCol, callSessionDoc } from './collections';

interface CallSessionDocument {
  contactId: string;
  contactName: string;
  contactPhone: string;
  direction: string;
  status: string;
  durationSeconds: number | null;
  recordingUrl: string | null;
  transcriptText: string | null;
  sentimentScore: number | null;
  sentimentLabel: string | null;
  aiCoachingNotes: string | null;
  assignedTo: string;
  vonageSessionId: string | null;
  startedAt: unknown;
  endedAt: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

function toDocument(session: CallSession): CallSessionDocument {
  return {
    contactId: session.contactId as string,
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
    assignedTo: session.assignedTo as string,
    vonageSessionId: session.vonageSessionId,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

function fromDocument(id: string, doc: CallSessionDocument): CallSession {
  const props: CallSessionProps = {
    contactId: createContactId(doc.contactId),
    contactName: doc.contactName,
    contactPhone: doc.contactPhone,
    direction: doc.direction as CallDirection,
    status: doc.status as CallStatus,
    durationSeconds: doc.durationSeconds,
    recordingUrl: doc.recordingUrl,
    transcriptText: doc.transcriptText,
    sentimentScore: doc.sentimentScore,
    sentimentLabel: doc.sentimentLabel as SentimentLabel | null,
    aiCoachingNotes: doc.aiCoachingNotes,
    assignedTo: createUserId(doc.assignedTo),
    vonageSessionId: doc.vonageSessionId,
    startedAt: doc.startedAt as CallSessionProps['startedAt'],
    endedAt: doc.endedAt as CallSessionProps['endedAt'],
    createdAt: doc.createdAt as CallSessionProps['createdAt'],
    updatedAt: doc.updatedAt as CallSessionProps['updatedAt'],
  };
  return CallSession.reconstitute(createCallSessionId(id), props);
}

export class FirestoreCallSessionRepository implements CallSessionRepository {
  constructor(private readonly db: Firestore) {}

  async save(session: CallSession): Promise<void> {
    const ref = callSessionDoc(this.db, session.id as string);
    await ref.set(toDocument(session), { merge: true });
  }

  async findById(id: CallSessionId): Promise<CallSession | null> {
    const snap = await callSessionDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return fromDocument(snap.id, snap.data() as CallSessionDocument);
  }

  async findByVonageSessionId(vonageSessionId: string): Promise<CallSession | null> {
    const snap = await callSessionsCol(this.db)
      .where('vonageSessionId', '==', vonageSessionId)
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return fromDocument(doc.id, doc.data() as CallSessionDocument);
  }

  async listByContact(contactId: ContactId, limit: number, offset: number): Promise<CallSession[]> {
    const snap = await callSessionsCol(this.db)
      .where('contactId', '==', contactId as string)
      .orderBy('createdAt', 'desc')
      .offset(offset)
      .limit(limit)
      .get();

    return snap.docs.map((d) => fromDocument(d.id, d.data() as CallSessionDocument));
  }

  async listByAgent(agentId: UserId, limit: number, offset: number): Promise<CallSession[]> {
    const snap = await callSessionsCol(this.db)
      .where('assignedTo', '==', agentId as string)
      .orderBy('createdAt', 'desc')
      .offset(offset)
      .limit(limit)
      .get();

    return snap.docs.map((d) => fromDocument(d.id, d.data() as CallSessionDocument));
  }

  async listRecent(limit: number, offset: number): Promise<{ sessions: CallSession[]; total: number }> {
    const col = callSessionsCol(this.db);
    const query = col.orderBy('createdAt', 'desc') as FirebaseFirestore.Query;

    const countSnap = await query.count().get();
    const total = countSnap.data().count;

    const snap = await query.offset(offset).limit(limit).get();
    const sessions = snap.docs.map((d) => fromDocument(d.id, d.data() as CallSessionDocument));

    return { sessions, total };
  }
}
