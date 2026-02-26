import type {
  Repository,
  ContactId,
  CompanyId,
  ConversationId,
  DealId,
  CrmProductId,
  QuoteId,
  ActivityId,
  PipelineId,
  PipelineStageId,
  LeadId,
  UserId,
} from '@meteotrack/shared-kernel';

import type { Contact } from '../../entities/Contact';
import type { Company } from '../../entities/Company';
import type { Deal } from '../../entities/Deal';
import type { CrmProduct } from '../../entities/CrmProduct';
import type { Pipeline } from '../../entities/Pipeline';
import type { Quote } from '../../entities/Quote';
import type { Activity } from '../../entities/Activity';
import type { Lead } from '../../entities/Lead';
import type { QuoteView } from '../../entities/QuoteView';

// --- Search/Filter types ---

export interface ContactSearchFilters {
  readonly status?: string;
  readonly ownerId?: string;
  readonly companyId?: string;
  readonly tags?: string[];
}

export interface CompanySearchFilters {
  readonly status?: string;
  readonly ownerId?: string;
  readonly tags?: string[];
  readonly voivodeship?: string;
}

// --- Repository Interfaces ---

export interface ContactRepository extends Repository<Contact, ContactId> {
  listByCompany(companyId: CompanyId): Promise<ReadonlyArray<Contact>>;
  search(
    query: string | null,
    filters: ContactSearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ contacts: Contact[]; total: number }>;
}

export interface CompanyRepository extends Repository<Company, CompanyId> {
  search(
    query: string | null,
    filters: CompanySearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ companies: Company[]; total: number }>;
}

export interface DealRepository extends Repository<Deal, DealId> {
  listByStage(
    pipelineId: PipelineId,
    stageId: PipelineStageId,
  ): Promise<ReadonlyArray<Deal>>;
  listByCompany(companyId: CompanyId): Promise<ReadonlyArray<Deal>>;
  listByOwner(ownerId: UserId): Promise<ReadonlyArray<Deal>>;
}

export interface CrmProductRepository extends Repository<CrmProduct, CrmProductId> {
  listActive(): Promise<ReadonlyArray<CrmProduct>>;
  findBySku(sku: string): Promise<CrmProduct | null>;
}

export interface QuoteRepository extends Repository<Quote, QuoteId> {
  listByDeal(dealId: DealId): Promise<ReadonlyArray<Quote>>;
  findByToken(token: string): Promise<Quote | null>;
}

export interface ActivityRepository {
  save(activity: Activity): Promise<void>;
  findById(id: ActivityId): Promise<Activity | null>;
  findByConversationId(conversationId: ConversationId): Promise<Activity | null>;
  listByContact(contactId: ContactId, limit: number): Promise<ReadonlyArray<Activity>>;
  listByCompany(companyId: CompanyId, limit: number): Promise<ReadonlyArray<Activity>>;
  listByDeal(dealId: DealId, limit: number): Promise<ReadonlyArray<Activity>>;
  listByType(type: string, limit: number): Promise<Activity[]>;
}

export interface PipelineRepository extends Repository<Pipeline, PipelineId> {
  findDefault(): Promise<Pipeline | null>;
  listAll(): Promise<ReadonlyArray<Pipeline>>;
}

// --- Lead ---

export interface LeadSearchFilters {
  readonly status?: string;
  readonly source?: string;
  readonly assignedTo?: string;
  readonly campaignId?: string;
  readonly tags?: string[];
}

// --- QuoteView ---

export interface QuoteViewRepository {
  save(view: QuoteView): Promise<void>;
  listByQuote(quoteId: QuoteId): Promise<ReadonlyArray<QuoteView>>;
  countByQuote(quoteId: QuoteId): Promise<number>;
}

// --- Lead ---

export interface LeadRepository extends Repository<Lead, LeadId> {
  search(
    query: string | null,
    filters: LeadSearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ leads: Lead[]; total: number }>;
  listByStatus(status: string): Promise<ReadonlyArray<Lead>>;
}
