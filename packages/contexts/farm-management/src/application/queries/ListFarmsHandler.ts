import type { AccountId } from '@meteotrack/shared-kernel';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';

export interface ListFarmsQuery {
  accountId: AccountId;
}

export interface FarmListItem {
  id: string;
  name: string;
  producerCode: string | null;
  totalAreaHectares: number;
  fieldCount: number;
  status: string;
}

export class ListFarmsHandler {
  constructor(private readonly farmRepo: FarmRepository) {}

  async execute(query: ListFarmsQuery): Promise<FarmListItem[]> {
    const farms = await this.farmRepo.findByAccountId(query.accountId);

    return farms.map((f) => ({
      id: f.id as string,
      name: f.name,
      producerCode: f.producerCode,
      totalAreaHectares: f.totalAreaHectares,
      fieldCount: f.fieldCount,
      status: f.status,
    }));
  }
}
