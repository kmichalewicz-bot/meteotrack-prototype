import type { Repository } from '@meteotrack/shared-kernel';
import type { FarmId, AccountId } from '@meteotrack/shared-kernel';
import type { Farm } from '../../entities/Farm';

export interface FarmRepository extends Repository<Farm, FarmId> {
  findByAccountId(accountId: AccountId): Promise<Farm[]>;
  findByProducerCode(producerCode: string): Promise<Farm | null>;
}
