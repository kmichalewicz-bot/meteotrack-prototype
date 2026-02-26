import type { Repository } from '@meteotrack/shared-kernel';
import type { FieldId, FarmId, AccountId } from '@meteotrack/shared-kernel';
import type { Field } from '../../entities/Field';

export interface FieldRepository extends Repository<Field, FieldId> {
  findByFarmId(farmId: FarmId): Promise<Field[]>;
  findByAccountId(accountId: AccountId): Promise<Field[]>;
  countByFarmId(farmId: FarmId): Promise<number>;
  countByAccountId(accountId: AccountId): Promise<number>;
  totalAreaByAccountId(accountId: AccountId): Promise<number>;
  findByLocation(latitude: number, longitude: number): Promise<Field[]>;
}
