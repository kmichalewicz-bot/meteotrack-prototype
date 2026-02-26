import type { Firestore } from 'firebase-admin/firestore';
import type { ConversationId, MessageId } from '@meteotrack/shared-kernel';
import { createMessageId, createConversationId, createUserId } from '@meteotrack/shared-kernel';
import { Message } from '../../domain/entities/Message';
import type { MessageProps } from '../../domain/entities/Message';
import type { MessageRepository } from '../../domain/ports/driven';
import type { Channel, MessageDirection, SenderType, MessageStatus } from '../../domain/value-objects';
import { messagesCol, messageDoc } from './collections';

interface MessageDocument {
  conversationId: string;
  direction: string;
  channel: string;
  body: string;
  mediaUrl: string | null;
  status: string;
  senderType: string;
  senderId: string | null;
  externalMessageId: string | null;
  sentAt: unknown;
  deliveredAt: unknown;
  readAt: unknown;
  createdAt: unknown;
}

function toDocument(msg: Message): MessageDocument {
  return {
    conversationId: msg.conversationId as string,
    direction: msg.direction,
    channel: msg.channel,
    body: msg.body,
    mediaUrl: msg.mediaUrl,
    status: msg.status,
    senderType: msg.senderType,
    senderId: msg.senderId as string | null,
    externalMessageId: msg.externalMessageId,
    sentAt: msg.sentAt,
    deliveredAt: msg.deliveredAt,
    readAt: msg.readAt,
    createdAt: msg.createdAt,
  };
}

function fromDocument(id: string, doc: MessageDocument): Message {
  const props: MessageProps = {
    conversationId: createConversationId(doc.conversationId),
    direction: doc.direction as MessageDirection,
    channel: doc.channel as Channel,
    body: doc.body,
    mediaUrl: doc.mediaUrl,
    status: doc.status as MessageStatus,
    senderType: doc.senderType as SenderType,
    senderId: doc.senderId ? createUserId(doc.senderId) : null,
    externalMessageId: doc.externalMessageId,
    sentAt: doc.sentAt as MessageProps['sentAt'],
    deliveredAt: doc.deliveredAt as MessageProps['deliveredAt'],
    readAt: doc.readAt as MessageProps['readAt'],
    createdAt: doc.createdAt as MessageProps['createdAt'],
  };
  return Message.reconstitute(createMessageId(id), props);
}

export class FirestoreMessageRepository implements MessageRepository {
  constructor(private readonly db: Firestore) {}

  async save(message: Message): Promise<void> {
    const ref = messageDoc(
      this.db,
      message.conversationId as string,
      message.id as string,
    );
    await ref.set(toDocument(message), { merge: true });
  }

  async findById(conversationId: ConversationId, messageId: MessageId): Promise<Message | null> {
    const snap = await messageDoc(
      this.db,
      conversationId as string,
      messageId as string,
    ).get();
    if (!snap.exists) return null;
    return fromDocument(snap.id, snap.data() as MessageDocument);
  }

  async listByConversation(
    conversationId: ConversationId,
    limit: number,
    offset: number,
  ): Promise<Message[]> {
    const snap = await messagesCol(this.db, conversationId as string)
      .orderBy('createdAt', 'asc')
      .offset(offset)
      .limit(limit)
      .get();

    return snap.docs.map((d) => fromDocument(d.id, d.data() as MessageDocument));
  }
}
