import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type { CallSessionId, ContactId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import type { CallDirection, CallStatus, SentimentLabel } from '../value-objects';
import {
  CALL_INITIATED,
  CALL_STARTED,
  CALL_COMPLETED,
  CALL_FAILED,
  CALL_MISSED,
  CALL_TRANSCRIBED,
  CALL_SENTIMENT_ANALYZED,
} from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CallSessionProps {
  readonly contactId: ContactId;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly direction: CallDirection;
  readonly status: CallStatus;
  readonly durationSeconds: number | null;
  readonly recordingUrl: string | null;
  readonly transcriptText: string | null;
  readonly sentimentScore: number | null;
  readonly sentimentLabel: SentimentLabel | null;
  readonly aiCoachingNotes: string | null;
  readonly assignedTo: UserId;
  readonly vonageSessionId: string | null;
  readonly startedAt: Timestamp;
  readonly endedAt: Timestamp | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'CallSession',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class CallSession extends AggregateRoot<CallSessionId> {
  private props: CallSessionProps;

  private constructor(id: CallSessionId, props: CallSessionProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------------

  static create(params: {
    id: CallSessionId;
    contactId: ContactId;
    contactName: string;
    contactPhone: string;
    direction: CallDirection;
    assignedTo: UserId;
    vonageSessionId?: string | null;
  }): CallSession {
    const now = createTimestamp();

    const props: CallSessionProps = {
      contactId: params.contactId,
      contactName: params.contactName,
      contactPhone: params.contactPhone,
      direction: params.direction,
      status: 'ringing',
      durationSeconds: null,
      recordingUrl: null,
      transcriptText: null,
      sentimentScore: null,
      sentimentLabel: null,
      aiCoachingNotes: null,
      assignedTo: params.assignedTo,
      vonageSessionId: params.vonageSessionId ?? null,
      startedAt: now,
      endedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const session = new CallSession(params.id, props);

    session.addDomainEvent({
      ...makeEventBase(CALL_INITIATED, params.id as string),
      contactId: params.contactId,
      direction: params.direction,
      assignedTo: params.assignedTo,
    });

    return session;
  }

  // -- Factory: reconstitute from persistence ---------------------------------

  static reconstitute(id: CallSessionId, props: CallSessionProps): CallSession {
    return new CallSession(id, props);
  }

  // -- Getters ----------------------------------------------------------------

  get contactId(): ContactId { return this.props.contactId; }
  get contactName(): string { return this.props.contactName; }
  get contactPhone(): string { return this.props.contactPhone; }
  get direction(): CallDirection { return this.props.direction; }
  get status(): CallStatus { return this.props.status; }
  get durationSeconds(): number | null { return this.props.durationSeconds; }
  get recordingUrl(): string | null { return this.props.recordingUrl; }
  get transcriptText(): string | null { return this.props.transcriptText; }
  get sentimentScore(): number | null { return this.props.sentimentScore; }
  get sentimentLabel(): SentimentLabel | null { return this.props.sentimentLabel; }
  get aiCoachingNotes(): string | null { return this.props.aiCoachingNotes; }
  get assignedTo(): UserId { return this.props.assignedTo; }
  get vonageSessionId(): string | null { return this.props.vonageSessionId; }
  get startedAt(): Timestamp { return this.props.startedAt; }
  get endedAt(): Timestamp | null { return this.props.endedAt; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands ---------------------------------------------------------------

  start(): void {
    this.props = {
      ...this.props,
      status: 'in_progress',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_STARTED, this.id as string),
      assignedTo: this.props.assignedTo,
    });
  }

  complete(recordingUrl: string | null, durationSeconds: number): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      status: 'completed',
      recordingUrl,
      durationSeconds,
      endedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_COMPLETED, this.id as string),
      contactId: this.props.contactId,
      direction: this.props.direction,
      durationSeconds,
      recordingUrl,
      assignedTo: this.props.assignedTo,
    });
  }

  fail(): void {
    this.props = {
      ...this.props,
      status: 'failed',
      endedAt: createTimestamp(),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_FAILED, this.id as string),
      assignedTo: this.props.assignedTo,
    });
  }

  miss(): void {
    this.props = {
      ...this.props,
      status: 'missed',
      endedAt: createTimestamp(),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_MISSED, this.id as string),
      contactId: this.props.contactId,
      direction: this.props.direction,
    });
  }

  transcribe(text: string): void {
    this.props = {
      ...this.props,
      transcriptText: text,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_TRANSCRIBED, this.id as string),
      contactId: this.props.contactId,
      transcriptText: text,
    });
  }

  analyzeSentiment(score: number, label: SentimentLabel, coachingNotes: string | null): void {
    this.props = {
      ...this.props,
      sentimentScore: score,
      sentimentLabel: label,
      aiCoachingNotes: coachingNotes,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CALL_SENTIMENT_ANALYZED, this.id as string),
      contactId: this.props.contactId,
      sentimentScore: score,
      sentimentLabel: label,
      aiCoachingNotes: coachingNotes,
    });
  }

  setVonageSessionId(sessionId: string): void {
    this.props = {
      ...this.props,
      vonageSessionId: sessionId,
      updatedAt: createTimestamp(),
    };
  }
}
