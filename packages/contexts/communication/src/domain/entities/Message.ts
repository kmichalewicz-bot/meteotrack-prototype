import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  MessageId,
  ConversationId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { Channel, MessageDirection, SenderType, MessageStatus } from '../value-objects';
import { MESSAGE_SENT, MESSAGE_RECEIVED, MESSAGE_DELIVERED, MESSAGE_FAILED } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MessageProps {
  readonly conversationId: ConversationId;
  readonly direction: MessageDirection;
  readonly channel: Channel;
  readonly body: string;
  readonly mediaUrl: string | null;
  readonly status: MessageStatus;
  readonly senderType: SenderType;
  readonly senderId: UserId | null;
  readonly externalMessageId: string | null;
  readonly sentAt: Timestamp | null;
  readonly deliveredAt: Timestamp | null;
  readonly readAt: Timestamp | null;
  readonly createdAt: Timestamp;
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
    aggregateType: 'Message',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Message extends AggregateRoot<MessageId> {
  private props: MessageProps;

  private constructor(id: MessageId, props: MessageProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new outbound message ------------------------------------------

  static createOutbound(params: {
    id: MessageId;
    conversationId: ConversationId;
    channel: Channel;
    body: string;
    mediaUrl?: string | null;
    senderId: UserId;
  }): Message {
    const now = createTimestamp();

    const props: MessageProps = {
      conversationId: params.conversationId,
      direction: 'outbound',
      channel: params.channel,
      body: params.body,
      mediaUrl: params.mediaUrl ?? null,
      status: 'pending',
      senderType: 'staff',
      senderId: params.senderId,
      externalMessageId: null,
      sentAt: null,
      deliveredAt: null,
      readAt: null,
      createdAt: now,
    };

    const msg = new Message(params.id, props);

    msg.addDomainEvent({
      ...makeEventBase(MESSAGE_SENT, params.id as string),
      conversationId: params.conversationId,
      channel: params.channel,
      direction: 'outbound',
    });

    return msg;
  }

  // -- Factory: new inbound message -------------------------------------------

  static createInbound(params: {
    id: MessageId;
    conversationId: ConversationId;
    channel: Channel;
    body: string;
    mediaUrl?: string | null;
    externalMessageId?: string | null;
  }): Message {
    const now = createTimestamp();

    const props: MessageProps = {
      conversationId: params.conversationId,
      direction: 'inbound',
      channel: params.channel,
      body: params.body,
      mediaUrl: params.mediaUrl ?? null,
      status: 'delivered',
      senderType: 'contact',
      senderId: null,
      externalMessageId: params.externalMessageId ?? null,
      sentAt: now,
      deliveredAt: now,
      readAt: null,
      createdAt: now,
    };

    const msg = new Message(params.id, props);

    msg.addDomainEvent({
      ...makeEventBase(MESSAGE_RECEIVED, params.id as string),
      conversationId: params.conversationId,
      channel: params.channel,
      direction: 'inbound',
    });

    return msg;
  }

  // -- Factory: reconstitute from persistence ---------------------------------

  static reconstitute(id: MessageId, props: MessageProps): Message {
    return new Message(id, props);
  }

  // -- Getters ----------------------------------------------------------------

  get conversationId(): ConversationId { return this.props.conversationId; }
  get direction(): MessageDirection { return this.props.direction; }
  get channel(): Channel { return this.props.channel; }
  get body(): string { return this.props.body; }
  get mediaUrl(): string | null { return this.props.mediaUrl; }
  get status(): MessageStatus { return this.props.status; }
  get senderType(): SenderType { return this.props.senderType; }
  get senderId(): UserId | null { return this.props.senderId; }
  get externalMessageId(): string | null { return this.props.externalMessageId; }
  get sentAt(): Timestamp | null { return this.props.sentAt; }
  get deliveredAt(): Timestamp | null { return this.props.deliveredAt; }
  get readAt(): Timestamp | null { return this.props.readAt; }
  get createdAt(): Timestamp { return this.props.createdAt; }

  // -- Commands ---------------------------------------------------------------

  markSent(externalMessageId?: string): void {
    this.props = {
      ...this.props,
      status: 'sent',
      sentAt: createTimestamp(),
      externalMessageId: externalMessageId ?? this.props.externalMessageId,
    };
  }

  markDelivered(): void {
    this.props = {
      ...this.props,
      status: 'delivered',
      deliveredAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(MESSAGE_DELIVERED, this.id as string),
      conversationId: this.props.conversationId,
    });
  }

  markFailed(): void {
    this.props = {
      ...this.props,
      status: 'failed',
    };

    this.addDomainEvent({
      ...makeEventBase(MESSAGE_FAILED, this.id as string),
      conversationId: this.props.conversationId,
    });
  }
}
