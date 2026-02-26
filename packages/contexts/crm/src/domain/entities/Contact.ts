import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  ContactId,
  CompanyId,
  UserId,
  Timestamp,
  ConversationId,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ContactStatus = 'active' | 'archived';
export type PreferredContactMethod = 'phone' | 'email' | 'sms' | 'whatsapp';
export type ContactRoleType = 'decision_maker' | 'technical' | 'billing' | 'other';
export type ContactLanguage = 'pl' | 'en' | 'de' | 'uk';

export interface CommunicationPreferences {
  readonly preferredChannel: PreferredContactMethod;
  readonly bestTimeToCall: string | null;
  readonly language: ContactLanguage;
  readonly doNotCall: boolean;
  readonly doNotSms: boolean;
}

export interface ContactProps {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly position: string | null;
  readonly contactRole: ContactRoleType;
  readonly preferredContactMethod: PreferredContactMethod;
  readonly companyId: CompanyId | null;
  readonly notes: string | null;
  readonly tags: string[];
  readonly ownerId: UserId;
  readonly status: ContactStatus;
  readonly communicationPreferences: CommunicationPreferences | null;
  readonly lastInteractionAt: Timestamp | null;
  readonly lastInteractionType: string | null;
  readonly totalCallsCount: number;
  readonly totalCallDurationSeconds: number;
  readonly averageSentimentScore: number | null;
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
    aggregateType: 'Contact',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Contact extends AggregateRoot<ContactId> {
  private props: ContactProps;

  private constructor(id: ContactId, props: ContactProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: ContactId;
    firstName: string;
    lastName: string;
    email?: string | null;
    phone?: string | null;
    position?: string | null;
    contactRole: ContactRoleType;
    preferredContactMethod: PreferredContactMethod;
    companyId?: CompanyId | null;
    notes?: string | null;
    tags?: string[];
    ownerId: UserId;
  }): Contact {
    const now = createTimestamp();

    const props: ContactProps = {
      firstName: params.firstName,
      lastName: params.lastName,
      email: params.email ?? null,
      phone: params.phone ?? null,
      position: params.position ?? null,
      contactRole: params.contactRole,
      preferredContactMethod: params.preferredContactMethod,
      companyId: params.companyId ?? null,
      notes: params.notes ?? null,
      tags: params.tags ?? [],
      ownerId: params.ownerId,
      status: 'active',
      communicationPreferences: null,
      lastInteractionAt: null,
      lastInteractionType: null,
      totalCallsCount: 0,
      totalCallDurationSeconds: 0,
      averageSentimentScore: null,
      createdAt: now,
      updatedAt: now,
    };

    const contact = new Contact(params.id, props);

    contact.addDomainEvent({
      ...makeEventBase('crm.contact.created', params.id as string),
      contactId: params.id,
      firstName: params.firstName,
      lastName: params.lastName,
      ownerId: params.ownerId,
    });

    return contact;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: ContactId, props: ContactProps): Contact {
    return new Contact(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get firstName(): string { return this.props.firstName; }
  get lastName(): string { return this.props.lastName; }
  get email(): string | null { return this.props.email; }
  get phone(): string | null { return this.props.phone; }
  get position(): string | null { return this.props.position; }
  get contactRole(): ContactRoleType { return this.props.contactRole; }
  get preferredContactMethod(): PreferredContactMethod { return this.props.preferredContactMethod; }
  get companyId(): CompanyId | null { return this.props.companyId; }
  get notes(): string | null { return this.props.notes; }
  get tags(): string[] { return this.props.tags; }
  get ownerId(): UserId { return this.props.ownerId; }
  get status(): ContactStatus { return this.props.status; }
  get communicationPreferences(): CommunicationPreferences | null { return this.props.communicationPreferences; }
  get lastInteractionAt(): Timestamp | null { return this.props.lastInteractionAt; }
  get lastInteractionType(): string | null { return this.props.lastInteractionType; }
  get totalCallsCount(): number { return this.props.totalCallsCount; }
  get totalCallDurationSeconds(): number { return this.props.totalCallDurationSeconds; }
  get averageSentimentScore(): number | null { return this.props.averageSentimentScore; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    firstName?: string;
    lastName?: string;
    email?: string | null;
    phone?: string | null;
    position?: string | null;
    contactRole?: ContactRoleType;
    preferredContactMethod?: PreferredContactMethod;
    notes?: string | null;
  }): void {
    this.props = {
      ...this.props,
      firstName: params.firstName ?? this.props.firstName,
      lastName: params.lastName ?? this.props.lastName,
      email: params.email !== undefined ? params.email : this.props.email,
      phone: params.phone !== undefined ? params.phone : this.props.phone,
      position: params.position !== undefined ? params.position : this.props.position,
      contactRole: params.contactRole ?? this.props.contactRole,
      preferredContactMethod: params.preferredContactMethod ?? this.props.preferredContactMethod,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.contact.updated', this.id as string),
      contactId: this.id,
    });
  }

  assignToCompany(companyId: CompanyId | null): void {
    this.props = {
      ...this.props,
      companyId,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.contact.updated', this.id as string),
      contactId: this.id,
      companyId,
    });
  }

  archive(): void {
    this.props = {
      ...this.props,
      status: 'archived',
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.contact.archived', this.id as string),
      contactId: this.id,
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

  removeTag(tag: string): void {
    this.props = {
      ...this.props,
      tags: this.props.tags.filter((t) => t !== tag),
      updatedAt: createTimestamp(),
    };
  }

  updateCommunicationStats(params: {
    callDurationSeconds: number;
    interactionType: string;
  }): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      totalCallsCount: this.props.totalCallsCount + 1,
      totalCallDurationSeconds: this.props.totalCallDurationSeconds + params.callDurationSeconds,
      lastInteractionAt: now,
      lastInteractionType: params.interactionType,
      updatedAt: now,
    };
  }

  updateAverageSentiment(score: number): void {
    this.props = {
      ...this.props,
      averageSentimentScore: score,
      updatedAt: createTimestamp(),
    };
  }
}
