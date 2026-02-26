import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  ActivityId,
  ContactId,
  CompanyId,
  ConversationId,
  DealId,
  QuoteId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ActivityType =
  | 'call'
  | 'email'
  | 'meeting'
  | 'visit'
  | 'note'
  | 'task'
  | 'system'
  | 'voice_call'
  | 'whatsapp'
  | 'sms_conversation'
  | 'ai_call';

export type SentimentLabel = 'positive' | 'neutral' | 'negative';
export type ChannelType = 'phone' | 'whatsapp' | 'sms' | 'webchat';

export type ActivitySource = 'manual' | 'system' | 'automation';

export interface ActivityProps {
  readonly type: ActivityType;
  readonly subject: string;
  readonly body: string;
  readonly contactId: ContactId | null;
  readonly companyId: CompanyId | null;
  readonly dealId: DealId | null;
  readonly quoteId: QuoteId | null;
  readonly callDuration: number | null;
  readonly callDirection: 'inbound' | 'outbound' | null;
  readonly createdBy: UserId;
  readonly assignedTo: UserId | null;
  readonly dueDate: Timestamp | null;
  readonly completedAt: Timestamp | null;
  readonly source: ActivitySource;
  readonly recordingUrl: string | null;
  readonly transcriptUrl: string | null;
  readonly sentimentScore: number | null;
  readonly sentimentLabel: SentimentLabel | null;
  readonly aiCoachingNotes: string | null;
  readonly conversationId: ConversationId | null;
  readonly channelType: ChannelType | null;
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
    aggregateType: 'Activity',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Activity extends AggregateRoot<ActivityId> {
  private props: ActivityProps;

  private constructor(id: ActivityId, props: ActivityProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: ActivityId;
    type: ActivityType;
    subject: string;
    body: string;
    contactId?: ContactId | null;
    companyId?: CompanyId | null;
    dealId?: DealId | null;
    quoteId?: QuoteId | null;
    callDuration?: number | null;
    callDirection?: 'inbound' | 'outbound' | null;
    createdBy: UserId;
    assignedTo?: UserId | null;
    dueDate?: Timestamp | null;
    source?: ActivitySource;
    recordingUrl?: string | null;
    transcriptUrl?: string | null;
    sentimentScore?: number | null;
    sentimentLabel?: SentimentLabel | null;
    aiCoachingNotes?: string | null;
    conversationId?: ConversationId | null;
    channelType?: ChannelType | null;
  }): Activity {
    const now = createTimestamp();

    const props: ActivityProps = {
      type: params.type,
      subject: params.subject,
      body: params.body,
      contactId: params.contactId ?? null,
      companyId: params.companyId ?? null,
      dealId: params.dealId ?? null,
      quoteId: params.quoteId ?? null,
      callDuration: params.callDuration ?? null,
      callDirection: params.callDirection ?? null,
      createdBy: params.createdBy,
      assignedTo: params.assignedTo ?? null,
      dueDate: params.dueDate ?? null,
      completedAt: null,
      source: params.source ?? 'manual',
      recordingUrl: params.recordingUrl ?? null,
      transcriptUrl: params.transcriptUrl ?? null,
      sentimentScore: params.sentimentScore ?? null,
      sentimentLabel: params.sentimentLabel ?? null,
      aiCoachingNotes: params.aiCoachingNotes ?? null,
      conversationId: params.conversationId ?? null,
      channelType: params.channelType ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const activity = new Activity(params.id, props);

    activity.addDomainEvent({
      ...makeEventBase('crm.activity.created', params.id as string),
      activityId: params.id,
      type: params.type,
      subject: params.subject,
      contactId: params.contactId ?? null,
      companyId: params.companyId ?? null,
      dealId: params.dealId ?? null,
    });

    return activity;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: ActivityId, props: ActivityProps): Activity {
    return new Activity(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get type(): ActivityType { return this.props.type; }
  get subject(): string { return this.props.subject; }
  get body(): string { return this.props.body; }
  get contactId(): ContactId | null { return this.props.contactId; }
  get companyId(): CompanyId | null { return this.props.companyId; }
  get dealId(): DealId | null { return this.props.dealId; }
  get quoteId(): QuoteId | null { return this.props.quoteId; }
  get callDuration(): number | null { return this.props.callDuration; }
  get callDirection(): 'inbound' | 'outbound' | null { return this.props.callDirection; }
  get createdBy(): UserId { return this.props.createdBy; }
  get assignedTo(): UserId | null { return this.props.assignedTo; }
  get dueDate(): Timestamp | null { return this.props.dueDate; }
  get completedAt(): Timestamp | null { return this.props.completedAt; }
  get source(): ActivitySource { return this.props.source; }
  get recordingUrl(): string | null { return this.props.recordingUrl; }
  get transcriptUrl(): string | null { return this.props.transcriptUrl; }
  get sentimentScore(): number | null { return this.props.sentimentScore; }
  get sentimentLabel(): SentimentLabel | null { return this.props.sentimentLabel; }
  get aiCoachingNotes(): string | null { return this.props.aiCoachingNotes; }
  get conversationId(): ConversationId | null { return this.props.conversationId; }
  get channelType(): ChannelType | null { return this.props.channelType; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  complete(): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      completedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.activity.completed', this.id as string),
      activityId: this.id,
      type: this.props.type,
    });
  }

  assignTo(userId: UserId): void {
    this.props = {
      ...this.props,
      assignedTo: userId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.activity.assigned', this.id as string),
      activityId: this.id,
      assignedTo: userId,
    });
  }

  updateTranscript(transcriptUrl: string): void {
    this.props = {
      ...this.props,
      transcriptUrl,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.activity.transcript_updated', this.id as string),
      activityId: this.id,
      transcriptUrl,
    });
  }

  updateSentiment(params: {
    sentimentScore: number;
    sentimentLabel: SentimentLabel;
    aiCoachingNotes: string | null;
  }): void {
    this.props = {
      ...this.props,
      sentimentScore: params.sentimentScore,
      sentimentLabel: params.sentimentLabel,
      aiCoachingNotes: params.aiCoachingNotes,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.activity.sentiment_updated', this.id as string),
      activityId: this.id,
      sentimentScore: params.sentimentScore,
      sentimentLabel: params.sentimentLabel,
    });
  }
}
