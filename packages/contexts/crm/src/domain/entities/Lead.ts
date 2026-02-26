import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  LeadId,
  UserId,
  CampaignId,
  ConversationId,
  ContactId,
  CompanyId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LeadSource = 'import' | 'manual' | 'referral' | 'inbound' | 'campaign';
export type LeadPipelineStatus = 'new' | 'contacted' | 'interested' | 'qualified' | 'rejected' | 'converted';

export interface ConversationRef {
  readonly conversationId: ConversationId;
  readonly timestamp: Timestamp;
  readonly channel: string;
}

export interface LeadConversionResult {
  readonly contactId: ContactId;
  readonly companyId: CompanyId;
  readonly convertedAt: Timestamp;
}

export interface LeadProps {
  readonly phoneNumber: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly regionId: string | null;
  readonly estimatedHectares: number | null;
  readonly estimatedCropTypes: string[];
  readonly source: LeadSource;
  readonly pipelineStatus: LeadPipelineStatus;
  readonly assignedTo: UserId | null;
  readonly campaignId: CampaignId | null;
  readonly conversationHistory: ConversationRef[];
  readonly conversionResult: LeadConversionResult | null;
  readonly notes: string | null;
  readonly tags: string[];
  readonly lastContactedAt: Timestamp | null;
  readonly nextFollowUpAt: Timestamp | null;
  readonly rejectionReason: string | null;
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
    aggregateType: 'Lead',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Lead extends AggregateRoot<LeadId> {
  private props: LeadProps;

  private constructor(id: LeadId, props: LeadProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -----------------------------------------------

  static create(params: {
    id: LeadId;
    phoneNumber: string;
    firstName?: string | null;
    lastName?: string | null;
    regionId?: string | null;
    estimatedHectares?: number | null;
    estimatedCropTypes?: string[];
    source: LeadSource;
    assignedTo?: UserId | null;
    campaignId?: CampaignId | null;
    notes?: string | null;
    tags?: string[];
  }): Lead {
    const now = createTimestamp();

    const props: LeadProps = {
      phoneNumber: params.phoneNumber,
      firstName: params.firstName ?? null,
      lastName: params.lastName ?? null,
      regionId: params.regionId ?? null,
      estimatedHectares: params.estimatedHectares ?? null,
      estimatedCropTypes: params.estimatedCropTypes ?? [],
      source: params.source,
      pipelineStatus: 'new',
      assignedTo: params.assignedTo ?? null,
      campaignId: params.campaignId ?? null,
      conversationHistory: [],
      conversionResult: null,
      notes: params.notes ?? null,
      tags: params.tags ?? [],
      lastContactedAt: null,
      nextFollowUpAt: null,
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
    };

    const lead = new Lead(params.id, props);

    lead.addDomainEvent({
      ...makeEventBase('crm.lead.created', params.id as string),
      leadId: params.id,
      phoneNumber: params.phoneNumber,
      firstName: params.firstName ?? null,
      lastName: params.lastName ?? null,
      source: params.source,
      assignedTo: params.assignedTo ?? null,
    });

    return lead;
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(id: LeadId, props: LeadProps): Lead {
    return new Lead(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get phoneNumber(): string { return this.props.phoneNumber; }
  get firstName(): string | null { return this.props.firstName; }
  get lastName(): string | null { return this.props.lastName; }
  get regionId(): string | null { return this.props.regionId; }
  get estimatedHectares(): number | null { return this.props.estimatedHectares; }
  get estimatedCropTypes(): string[] { return this.props.estimatedCropTypes; }
  get source(): LeadSource { return this.props.source; }
  get pipelineStatus(): LeadPipelineStatus { return this.props.pipelineStatus; }
  get assignedTo(): UserId | null { return this.props.assignedTo; }
  get campaignId(): CampaignId | null { return this.props.campaignId; }
  get conversationHistory(): ConversationRef[] { return this.props.conversationHistory; }
  get conversionResult(): LeadConversionResult | null { return this.props.conversionResult; }
  get notes(): string | null { return this.props.notes; }
  get tags(): string[] { return this.props.tags; }
  get lastContactedAt(): Timestamp | null { return this.props.lastContactedAt; }
  get nextFollowUpAt(): Timestamp | null { return this.props.nextFollowUpAt; }
  get rejectionReason(): string | null { return this.props.rejectionReason; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -------------------------------------------------------------

  updateDetails(params: {
    firstName?: string | null;
    lastName?: string | null;
    regionId?: string | null;
    estimatedHectares?: number | null;
    estimatedCropTypes?: string[];
    notes?: string | null;
  }): void {
    this.props = {
      ...this.props,
      firstName: params.firstName !== undefined ? params.firstName : this.props.firstName,
      lastName: params.lastName !== undefined ? params.lastName : this.props.lastName,
      regionId: params.regionId !== undefined ? params.regionId : this.props.regionId,
      estimatedHectares: params.estimatedHectares !== undefined ? params.estimatedHectares : this.props.estimatedHectares,
      estimatedCropTypes: params.estimatedCropTypes ?? this.props.estimatedCropTypes,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.updated', this.id as string),
      leadId: this.id,
    });
  }

  markContacted(): void {
    this.props = {
      ...this.props,
      pipelineStatus: 'contacted',
      lastContactedAt: createTimestamp(),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.updated', this.id as string),
      leadId: this.id,
    });
  }

  qualify(): void {
    this.props = {
      ...this.props,
      pipelineStatus: 'qualified',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.qualified', this.id as string),
      leadId: this.id,
    });
  }

  reject(reason: string): void {
    this.props = {
      ...this.props,
      pipelineStatus: 'rejected',
      rejectionReason: reason,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.rejected', this.id as string),
      leadId: this.id,
      reason,
    });
  }

  convertToContact(contactId: ContactId, companyId: CompanyId): void {
    this.props = {
      ...this.props,
      pipelineStatus: 'converted',
      conversionResult: {
        contactId,
        companyId,
        convertedAt: createTimestamp(),
      },
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.converted', this.id as string),
      leadId: this.id,
      contactId,
      companyId,
    });
  }

  assignTo(userId: UserId | null): void {
    this.props = {
      ...this.props,
      assignedTo: userId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.lead.updated', this.id as string),
      leadId: this.id,
      assignedTo: userId,
    });
  }

  addConversation(ref: ConversationRef): void {
    this.props = {
      ...this.props,
      conversationHistory: [...this.props.conversationHistory, ref],
      lastContactedAt: ref.timestamp,
      updatedAt: createTimestamp(),
    };
  }

  setNextFollowUp(at: Timestamp | null): void {
    this.props = {
      ...this.props,
      nextFollowUpAt: at,
      updatedAt: createTimestamp(),
    };
  }

  addTag(tag: string): void {
    if (this.props.tags.includes(tag)) return;
    this.props = {
      ...this.props,
      tags: [...this.props.tags, tag],
      updatedAt: createTimestamp(),
    };
  }

  removeTag(tag: string): void {
    this.props = {
      ...this.props,
      tags: this.props.tags.filter((t) => t !== tag),
      updatedAt: createTimestamp(),
    };
  }
}
