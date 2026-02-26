import type { Firestore } from 'firebase-admin/firestore';
import type { LeadId, UserId, CampaignId, ConversationId, ContactId, CompanyId, Timestamp } from '@meteotrack/shared-kernel';
import { createLeadId, createUserId, createCampaignId, createConversationId, createContactId, createCompanyId } from '@meteotrack/shared-kernel';
import { Lead } from '../../domain/entities/Lead';
import type {
  LeadProps,
  LeadSource,
  LeadPipelineStatus,
  ConversationRef,
  LeadConversionResult,
} from '../../domain/entities/Lead';
import { leadsCol, leadDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface LeadDocument {
  phoneNumber: string;
  firstName: string | null;
  lastName: string | null;
  regionId: string | null;
  estimatedHectares: number | null;
  estimatedCropTypes: string[];
  source: string;
  pipelineStatus: string;
  assignedTo: string | null;
  campaignId: string | null;
  conversationHistory: Array<{ conversationId: string; timestamp: { seconds: number; nanoseconds: number }; channel: string }>;
  conversionResult: { contactId: string; companyId: string; convertedAt: { seconds: number; nanoseconds: number } } | null;
  notes: string | null;
  tags: string[];
  lastContactedAt: { seconds: number; nanoseconds: number } | null;
  nextFollowUpAt: { seconds: number; nanoseconds: number } | null;
  rejectionReason: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
  // Search fields
  _search_phoneNumber?: string;
  _search_firstName?: string;
  _search_lastName?: string;
}

function toDocument(lead: Lead): LeadDocument {
  return {
    phoneNumber: lead.phoneNumber,
    firstName: lead.firstName,
    lastName: lead.lastName,
    regionId: lead.regionId,
    estimatedHectares: lead.estimatedHectares,
    estimatedCropTypes: lead.estimatedCropTypes,
    source: lead.source,
    pipelineStatus: lead.pipelineStatus,
    assignedTo: lead.assignedTo as string | null,
    campaignId: lead.campaignId as string | null,
    conversationHistory: lead.conversationHistory.map((c) => ({
      conversationId: c.conversationId as string,
      timestamp: c.timestamp as { seconds: number; nanoseconds: number },
      channel: c.channel,
    })),
    conversionResult: lead.conversionResult
      ? {
          contactId: lead.conversionResult.contactId as string,
          companyId: lead.conversionResult.companyId as string,
          convertedAt: lead.conversionResult.convertedAt as { seconds: number; nanoseconds: number },
        }
      : null,
    notes: lead.notes,
    tags: lead.tags,
    lastContactedAt: lead.lastContactedAt as { seconds: number; nanoseconds: number } | null,
    nextFollowUpAt: lead.nextFollowUpAt as { seconds: number; nanoseconds: number } | null,
    rejectionReason: lead.rejectionReason,
    createdAt: lead.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: lead.updatedAt as { seconds: number; nanoseconds: number },
    // Lowercase copies for case-insensitive prefix search
    _search_phoneNumber: lead.phoneNumber,
    _search_firstName: lead.firstName?.toLowerCase() ?? undefined,
    _search_lastName: lead.lastName?.toLowerCase() ?? undefined,
  } as LeadDocument;
}

function toDomain(id: string, data: LeadDocument): Lead {
  const props: LeadProps = {
    phoneNumber: data.phoneNumber,
    firstName: data.firstName ?? null,
    lastName: data.lastName ?? null,
    regionId: data.regionId ?? null,
    estimatedHectares: data.estimatedHectares ?? null,
    estimatedCropTypes: data.estimatedCropTypes ?? [],
    source: data.source as LeadSource,
    pipelineStatus: data.pipelineStatus as LeadPipelineStatus,
    assignedTo: data.assignedTo ? createUserId(data.assignedTo) : null,
    campaignId: data.campaignId ? createCampaignId(data.campaignId) : null,
    conversationHistory: (data.conversationHistory ?? []).map((c): ConversationRef => ({
      conversationId: createConversationId(c.conversationId),
      timestamp: c.timestamp as Timestamp,
      channel: c.channel,
    })),
    conversionResult: data.conversionResult
      ? {
          contactId: createContactId(data.conversionResult.contactId),
          companyId: createCompanyId(data.conversionResult.companyId),
          convertedAt: data.conversionResult.convertedAt as Timestamp,
        } as LeadConversionResult
      : null,
    notes: data.notes ?? null,
    tags: data.tags ?? [],
    lastContactedAt: data.lastContactedAt ? (data.lastContactedAt as Timestamp) : null,
    nextFollowUpAt: data.nextFollowUpAt ? (data.nextFollowUpAt as Timestamp) : null,
    rejectionReason: data.rejectionReason ?? null,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return Lead.reconstitute(createLeadId(id), props);
}

// ---------------------------------------------------------------------------
// Search filters
// ---------------------------------------------------------------------------

export interface LeadSearchFilters {
  status?: string;
  source?: string;
  assignedTo?: string;
  campaignId?: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreLeadRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: LeadId): Promise<Lead | null> {
    const snap = await leadDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as LeadDocument);
  }

  async save(lead: Lead): Promise<void> {
    const ref = leadDoc(this.db, lead.id as string);
    await ref.set(toDocument(lead), { merge: true });
  }

  async delete(id: LeadId): Promise<void> {
    await leadDoc(this.db, id as string).delete();
  }

  async listByStatus(status: LeadPipelineStatus): Promise<Lead[]> {
    const snap = await leadsCol(this.db)
      .where('pipelineStatus', '==', status)
      .orderBy('updatedAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as LeadDocument));
  }

  async search(
    query: string | null,
    filters: LeadSearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ leads: Lead[]; total: number }> {
    let ref: FirebaseFirestore.Query = leadsCol(this.db);

    if (filters.status) {
      ref = ref.where('pipelineStatus', '==', filters.status);
    }
    if (filters.source) {
      ref = ref.where('source', '==', filters.source);
    }
    if (filters.assignedTo) {
      ref = ref.where('assignedTo', '==', filters.assignedTo);
    }
    if (filters.campaignId) {
      ref = ref.where('campaignId', '==', filters.campaignId);
    }
    if (filters.tags && filters.tags.length > 0) {
      ref = ref.where('tags', 'array-contains-any', filters.tags);
    }

    if (query) {
      const lowerQuery = query.toLowerCase();
      const snap = await ref.limit(500).get();
      const all = snap.docs
        .map((d) => ({ id: d.id, data: d.data() as LeadDocument }))
        .filter((item) => {
          const phone = item.data._search_phoneNumber ?? item.data.phoneNumber;
          const fn = item.data._search_firstName ?? (item.data.firstName?.toLowerCase() ?? '');
          const ln = item.data._search_lastName ?? (item.data.lastName?.toLowerCase() ?? '');
          return phone.startsWith(lowerQuery) || fn.startsWith(lowerQuery) || ln.startsWith(lowerQuery);
        });
      const total = all.length;
      const page = all.slice(offset, offset + limit);
      return {
        leads: page.map((item) => toDomain(item.id, item.data)),
        total,
      };
    }

    ref = ref.orderBy('updatedAt', 'desc');
    const countSnap = await ref.count().get();
    const total = countSnap.data().count;

    const snap = await ref.offset(offset).limit(limit).get();
    return {
      leads: snap.docs.map((d) => toDomain(d.id, d.data() as LeadDocument)),
      total,
    };
  }
}
