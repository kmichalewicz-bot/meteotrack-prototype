import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type { ConversationId, ContactId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import type { Channel, ConversationStatus } from '../value-objects';
import {
  CONVERSATION_CREATED,
  CONVERSATION_CLOSED,
  CONVERSATION_ARCHIVED,
} from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ConversationProps {
  readonly contactId: ContactId;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly channel: Channel;
  readonly status: ConversationStatus;
  readonly lastMessageAt: Timestamp | null;
  readonly lastMessagePreview: string | null;
  readonly unreadCount: number;
  readonly assignedTo: UserId | null;
  readonly tags: string[];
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
    aggregateType: 'Conversation',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Conversation extends AggregateRoot<ConversationId> {
  private props: ConversationProps;

  private constructor(id: ConversationId, props: ConversationProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------------

  static create(params: {
    id: ConversationId;
    contactId: ContactId;
    contactName: string;
    contactPhone: string;
    channel: Channel;
    assignedTo?: UserId | null;
    tags?: string[];
  }): Conversation {
    const now = createTimestamp();

    const props: ConversationProps = {
      contactId: params.contactId,
      contactName: params.contactName,
      contactPhone: params.contactPhone,
      channel: params.channel,
      status: 'active',
      lastMessageAt: null,
      lastMessagePreview: null,
      unreadCount: 0,
      assignedTo: params.assignedTo ?? null,
      tags: params.tags ?? [],
      createdAt: now,
      updatedAt: now,
    };

    const conv = new Conversation(params.id, props);

    conv.addDomainEvent({
      ...makeEventBase(CONVERSATION_CREATED, params.id as string),
      contactId: params.contactId,
      channel: params.channel,
    });

    return conv;
  }

  // -- Factory: reconstitute from persistence ---------------------------------

  static reconstitute(id: ConversationId, props: ConversationProps): Conversation {
    return new Conversation(id, props);
  }

  // -- Getters ----------------------------------------------------------------

  get contactId(): ContactId { return this.props.contactId; }
  get contactName(): string { return this.props.contactName; }
  get contactPhone(): string { return this.props.contactPhone; }
  get channel(): Channel { return this.props.channel; }
  get status(): ConversationStatus { return this.props.status; }
  get lastMessageAt(): Timestamp | null { return this.props.lastMessageAt; }
  get lastMessagePreview(): string | null { return this.props.lastMessagePreview; }
  get unreadCount(): number { return this.props.unreadCount; }
  get assignedTo(): UserId | null { return this.props.assignedTo; }
  get tags(): string[] { return this.props.tags; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands ---------------------------------------------------------------

  recordOutboundMessage(preview: string): void {
    this.props = {
      ...this.props,
      lastMessageAt: createTimestamp(),
      lastMessagePreview: preview.slice(0, 100),
      updatedAt: createTimestamp(),
    };
  }

  recordInboundMessage(preview: string): void {
    this.props = {
      ...this.props,
      lastMessageAt: createTimestamp(),
      lastMessagePreview: preview.slice(0, 100),
      unreadCount: this.props.unreadCount + 1,
      updatedAt: createTimestamp(),
    };
  }

  markRead(): void {
    this.props = {
      ...this.props,
      unreadCount: 0,
      updatedAt: createTimestamp(),
    };
  }

  assignTo(userId: UserId | null): void {
    this.props = {
      ...this.props,
      assignedTo: userId,
      updatedAt: createTimestamp(),
    };
  }

  close(): void {
    this.props = {
      ...this.props,
      status: 'closed',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CONVERSATION_CLOSED, this.id as string),
      contactId: this.props.contactId,
    });
  }

  archive(): void {
    this.props = {
      ...this.props,
      status: 'archived',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(CONVERSATION_ARCHIVED, this.id as string),
      contactId: this.props.contactId,
    });
  }

  addTag(tag: string): void {
    if (this.props.tags.includes(tag)) return;
    this.props = {
      ...this.props,
      tags: [...this.props.tags, tag],
      updatedAt: createTimestamp(),
    };
  }
}
