import { createCompanyId, createUserId } from '@meteotrack/shared-kernel';
import type { Deal, DealStatus } from '../../domain/entities/Deal';
import type { DealRepository } from '../../domain/ports/driven';

export interface ListDealsQuery {
  ownerId?: string;
  companyId?: string;
  status?: DealStatus;
  currentUserId: string;
}

export interface ListDealsResult {
  deals: ReadonlyArray<Deal>;
}

export class ListDealsHandler {
  constructor(private readonly dealRepo: DealRepository) {}

  async execute(query: ListDealsQuery): Promise<ListDealsResult> {
    let deals: ReadonlyArray<Deal>;

    if (query.companyId) {
      deals = await this.dealRepo.listByCompany(createCompanyId(query.companyId));
    } else if (query.ownerId) {
      deals = await this.dealRepo.listByOwner(createUserId(query.ownerId));
    } else {
      deals = await this.dealRepo.listByOwner(createUserId(query.currentUserId));
    }

    return { deals };
  }
}
