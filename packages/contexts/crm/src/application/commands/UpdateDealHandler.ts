import { createDealId } from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import type { DealLineItemProps } from '../../domain/entities/Deal';
import type { DealRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface UpdateDealCommand {
  dealId: string;
  name?: string;
  season?: string;
  expectedCloseDate?: Timestamp | null;
  notes?: string | null;
  tags?: string[];
  lineItems?: DealLineItemProps[];
}

export interface UpdateDealResult {
  success: boolean;
}

export class UpdateDealHandler {
  constructor(
    private readonly dealRepo: DealRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateDealCommand): Promise<UpdateDealResult> {
    const dealId = createDealId(cmd.dealId);
    const deal = await this.dealRepo.findById(dealId);

    if (!deal) {
      throw new HttpsError('not-found', 'Deal not found');
    }

    deal.updateDetails({
      name: cmd.name,
      season: cmd.season,
      expectedCloseDate: cmd.expectedCloseDate,
      notes: cmd.notes,
      tags: cmd.tags,
    });

    // Replace line items if provided
    if (cmd.lineItems) {
      // Remove existing and re-add
      for (const existing of deal.lineItems) {
        deal.removeLineItem(existing.id);
      }
      for (const item of cmd.lineItems) {
        deal.addLineItem(item);
      }
    }

    await this.dealRepo.save(deal);

    await this.eventPublisher.publishMany(deal.clearDomainEvents());

    return { success: true };
  }
}
