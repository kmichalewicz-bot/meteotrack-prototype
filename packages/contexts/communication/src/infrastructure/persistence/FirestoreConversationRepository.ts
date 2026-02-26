import type { Firestore } from 'firebase-admin/firestore';
import type { ConversationId, ContactId } from '@meteotrack/shared-kernel';
import { createConversationId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { Conversation } from '../../domain/entities/Conversation';
import type { ConversationProps } from '../../domain/entities/Conversation';
import type { ConversationRepository, ConversationSearchFilters } from '../../domain/ports/driven';
import type { Channel, ConversationStatus } from '../../domain/value-objects';
import { conversationsCol, conversationDoc } from './collections';

interface ConversationDocument {
  contactId: string;
  contactName: string;
  contactPhone: string;
  channel: string;
  status: string;
  lastMessageAt: unknown;
  lastMessagePreview: string | null;
  unreadCount: number;
  assignedTo: string | null;
  tags: string[];
  createdAt: unknown;
  updatedAt: unknown;
  _search_contactName: string;
  _search_contactPhone: string;
}

function toDocument(conv: Conversation): ConversationDocument {
  return {
    contactId: conv.contactId as string,
    contactName: conv.contactName,
    contactPhone: conv.contactPhone,
    channel: conv.channel,
    status: conv.status,
    lastMessageAt: conv.lastMessageAt,
    lastMessagePreview: conv.lastMessagePreview,
    unreadCount: conv.unreadCount,
    assignedTo: conv.assignedTo as string | null,
    tags: conv.tags,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    _search_contactName: conv.contactName.toLowerCase(),
    _search_contactPhone: conv.contactPhone,
  };
}

function fromDocument(id: string, doc: ConversationDocument): Conversation {
  const props: ConversationProps = {
    contactId: createContactId(doc.contactId),
    contactName: doc.contactName,
    contactPhone: doc.contactPhone,
    channel: doc.channel as Channel,
    status: doc.status as ConversationStatus,
    lastMessageAt: doc.lastMessageAt as ConversationProps['lastMessageAt'],
    lastMessagePreview: doc.lastMessagePreview,
    unreadCount: doc.unreadCount,
    assignedTo: doc.assignedTo ? createUserId(doc.assignedTo) : null,
    tags: doc.tags ?? [],
    createdAt: doc.createdAt as ConversationProps['createdAt'],
    updatedAt: doc.updatedAt as ConversationProps['updatedAt'],
  };
  return Conversation.reconstitute(createConversationId(id), props);
}

export class FirestoreConversationRepository implements ConversationRepository {
  constructor(private readonly db: Firestore) {}

  async save(conversation: Conversation): Promise<void> {
    const ref = conversationDoc(this.db, conversation.id as string);
    await ref.set(toDocument(conversation), { merge: true });
  }

  async findById(id: ConversationId): Promise<Conversation | null> {
    const snap = await conversationDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return fromDocument(snap.id, snap.data() as ConversationDocument);
  }

  async findByContactAndChannel(contactId: ContactId, channel: Channel): Promise<Conversation | null> {
    const snap = await conversationsCol(this.db)
      .where('contactId', '==', contactId as string)
      .where('channel', '==', channel)
      .where('status', '==', 'active')
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return fromDocument(doc.id, doc.data() as ConversationDocument);
  }

  async search(
    filters: ConversationSearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ conversations: Conversation[]; total: number }> {
    let query = conversationsCol(this.db).orderBy('updatedAt', 'desc') as FirebaseFirestore.Query;

    if (filters.status) {
      query = query.where('status', '==', filters.status);
    }
    if (filters.channel) {
      query = query.where('channel', '==', filters.channel);
    }
    if (filters.assignedTo) {
      query = query.where('assignedTo', '==', filters.assignedTo);
    }

    const countSnap = await query.count().get();
    const total = countSnap.data().count;

    const snap = await query.offset(offset).limit(limit).get();
    const conversations = snap.docs.map((d) => fromDocument(d.id, d.data() as ConversationDocument));

    return { conversations, total };
  }
}
