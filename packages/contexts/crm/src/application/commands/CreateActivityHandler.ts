import {
  createActivityId,
  createContactId,
  createCompanyId,
  createDealId,
  createQuoteId,
  createUserId,
} from '@meteotrack/shared-kernel';
import type {
  ActivityId,
  ContactId,
  CompanyId,
  DealId,
  QuoteId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import { Activity } from '../../domain/entities/Activity';
import type { ActivityType, ActivitySource } from '../../domain/entities/Activity';
import type { ActivityRepository } from '../../domain/ports/driven';

export interface CreateActivityCommand {
  type: ActivityType;
  subject: string;
  body: string;
  contactId?: string | null;
  companyId?: string | null;
  dealId?: string | null;
  quoteId?: string | null;
  callDuration?: number | null;
  callDirection?: 'inbound' | 'outbound' | null;
  createdBy: UserId;
  assignedTo?: string | null;
  dueDate?: Timestamp | null;
  source?: ActivitySource;
}

export interface CreateActivityResult {
  activityId: ActivityId;
}

export class CreateActivityHandler {
  constructor(private readonly activityRepo: ActivityRepository) {}

  async execute(cmd: CreateActivityCommand): Promise<CreateActivityResult> {
    const activityId = createActivityId(crypto.randomUUID());

    const activity = Activity.create({
      id: activityId,
      type: cmd.type,
      subject: cmd.subject,
      body: cmd.body,
      contactId: cmd.contactId ? createContactId(cmd.contactId) : null,
      companyId: cmd.companyId ? createCompanyId(cmd.companyId) : null,
      dealId: cmd.dealId ? createDealId(cmd.dealId) : null,
      quoteId: cmd.quoteId ? createQuoteId(cmd.quoteId) : null,
      callDuration: cmd.callDuration,
      callDirection: cmd.callDirection,
      createdBy: cmd.createdBy,
      assignedTo: cmd.assignedTo ? createUserId(cmd.assignedTo) : null,
      dueDate: cmd.dueDate,
      source: cmd.source,
    });

    await this.activityRepo.save(activity);

    return { activityId };
  }
}
