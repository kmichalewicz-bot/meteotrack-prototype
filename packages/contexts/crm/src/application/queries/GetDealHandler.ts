import { createDealId } from '@meteotrack/shared-kernel';
import type { Deal } from '../../domain/entities/Deal';
import type { DealRepository } from '../../domain/ports/driven';
import { HttpsError } from 'firebase-functions/v2/https';

export interface GetDealQuery {
  dealId: string;
}

export type GetDealResult = Deal;

export class GetDealHandler {
  constructor(private readonly dealRepo: DealRepository) {}

  async execute(query: GetDealQuery): Promise<GetDealResult> {
    const dealId = createDealId(query.dealId);
    const deal = await this.dealRepo.findById(dealId);

    if (!deal) {
      throw new HttpsError('not-found', 'Deal not found');
    }

    return deal;
  }
}
