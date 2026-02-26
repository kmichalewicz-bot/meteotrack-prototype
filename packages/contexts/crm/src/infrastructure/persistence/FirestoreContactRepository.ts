import type { Firestore } from 'firebase-admin/firestore';
import type { ContactId, CompanyId, UserId, Timestamp, ConversationId } from '@meteotrack/shared-kernel';
import { createContactId, createCompanyId, createUserId } from '@meteotrack/shared-kernel';
import { Contact } from '../../domain/entities/Contact';
import type {
  ContactProps,
  ContactStatus,
  ContactRoleType,
  PreferredContactMethod,
  CommunicationPreferences,
} from '../../domain/entities/Contact';
import { contactsCol, contactDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface ContactDocument {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  contactRole: string;
  preferredContactMethod: string;
  companyId: string | null;
  notes: string | null;
  tags: string[];
  ownerId: string;
  status: string;
  communicationPreferences?: CommunicationPreferences | null;
  lastInteractionAt?: { seconds: number; nanoseconds: number } | null;
  lastInteractionType?: string | null;
  totalCallsCount?: number;
  totalCallDurationSeconds?: number;
  averageSentimentScore?: number | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
  // Lowercase search fields
  _search_firstName?: string;
  _search_lastName?: string;
  _search_email?: string;
}

function toDocument(contact: Contact): ContactDocument {
  return {
    firstName: contact.firstName,
    lastName: contact.lastName,
    email: contact.email,
    phone: contact.phone,
    position: contact.position,
    contactRole: contact.contactRole,
    preferredContactMethod: contact.preferredContactMethod,
    companyId: contact.companyId as string | null,
    notes: contact.notes,
    tags: contact.tags,
    ownerId: contact.ownerId as string,
    status: contact.status,
    communicationPreferences: contact.communicationPreferences,
    lastInteractionAt: contact.lastInteractionAt as { seconds: number; nanoseconds: number } | null,
    lastInteractionType: contact.lastInteractionType,
    totalCallsCount: contact.totalCallsCount,
    totalCallDurationSeconds: contact.totalCallDurationSeconds,
    averageSentimentScore: contact.averageSentimentScore,
    createdAt: contact.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: contact.updatedAt as { seconds: number; nanoseconds: number },
    // Lowercase copies for case-insensitive prefix search
    _search_firstName: contact.firstName.toLowerCase(),
    _search_lastName: contact.lastName.toLowerCase(),
    _search_email: contact.email?.toLowerCase() ?? null,
  } as ContactDocument;
}

function toDomain(id: string, data: ContactDocument): Contact {
  const props: ContactProps = {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    position: data.position,
    contactRole: data.contactRole as ContactRoleType,
    preferredContactMethod: data.preferredContactMethod as PreferredContactMethod,
    companyId: data.companyId ? createCompanyId(data.companyId) : null,
    notes: data.notes,
    tags: data.tags ?? [],
    ownerId: createUserId(data.ownerId),
    status: data.status as ContactStatus,
    communicationPreferences: data.communicationPreferences ?? null,
    lastInteractionAt: (data.lastInteractionAt as Timestamp) ?? null,
    lastInteractionType: data.lastInteractionType ?? null,
    totalCallsCount: data.totalCallsCount ?? 0,
    totalCallDurationSeconds: data.totalCallDurationSeconds ?? 0,
    averageSentimentScore: data.averageSentimentScore ?? null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return Contact.reconstitute(createContactId(id), props);
}

// ---------------------------------------------------------------------------
// Search filters
// ---------------------------------------------------------------------------

export interface ContactSearchFilters {
  status?: ContactStatus;
  ownerId?: string;
  companyId?: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreContactRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: ContactId): Promise<Contact | null> {
    const snap = await contactDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as ContactDocument);
  }

  async save(contact: Contact): Promise<void> {
    const ref = contactDoc(this.db, contact.id as string);
    await ref.set(toDocument(contact), { merge: true });
  }

  async delete(id: ContactId): Promise<void> {
    await contactDoc(this.db, id as string).delete();
  }

  async listByCompany(companyId: CompanyId): Promise<Contact[]> {
    const snap = await contactsCol(this.db)
      .where('companyId', '==', companyId as string)
      .where('status', '==', 'active')
      .orderBy('lastName')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as ContactDocument));
  }

  async search(
    query: string | null,
    filters: ContactSearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ contacts: Contact[]; total: number }> {
    let ref: FirebaseFirestore.Query = contactsCol(this.db);

    // Apply filters
    if (filters.status) {
      ref = ref.where('status', '==', filters.status);
    }
    if (filters.ownerId) {
      ref = ref.where('ownerId', '==', filters.ownerId);
    }
    if (filters.companyId) {
      ref = ref.where('companyId', '==', filters.companyId);
    }
    if (filters.tags && filters.tags.length > 0) {
      ref = ref.where('tags', 'array-contains-any', filters.tags);
    }

    // Firestore does not support OR across multiple fields natively,
    // so for text search we fetch a reasonable batch and filter in memory.
    if (query) {
      const lowerQuery = query.toLowerCase();
      const snap = await ref.limit(500).get();
      const all = snap.docs
        .map((d) => ({ id: d.id, data: d.data() as ContactDocument }))
        .filter((item) => {
          const fn = item.data._search_firstName ?? item.data.firstName.toLowerCase();
          const ln = item.data._search_lastName ?? item.data.lastName.toLowerCase();
          const em = item.data._search_email ?? (item.data.email?.toLowerCase() ?? '');
          return fn.startsWith(lowerQuery) || ln.startsWith(lowerQuery) || em.startsWith(lowerQuery);
        });
      const total = all.length;
      const page = all.slice(offset, offset + limit);
      return {
        contacts: page.map((item) => toDomain(item.id, item.data)),
        total,
      };
    }

    // No text query -- paginate via Firestore
    ref = ref.orderBy('updatedAt', 'desc');
    const countSnap = await ref.count().get();
    const total = countSnap.data().count;

    const snap = await ref.offset(offset).limit(limit).get();
    return {
      contacts: snap.docs.map((d) => toDomain(d.id, d.data() as ContactDocument)),
      total,
    };
  }
}
