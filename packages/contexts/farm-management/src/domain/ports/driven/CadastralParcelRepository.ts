import type { Repository } from '@meteotrack/shared-kernel';
import type { CadastralParcelId, FieldId } from '@meteotrack/shared-kernel';
import type { CadastralParcel } from '../../entities/CadastralParcel';

export interface CadastralParcelRepository extends Repository<CadastralParcel, CadastralParcelId> {
  findByFullNumber(fullNumber: string): Promise<CadastralParcel | null>;
  findByFieldId(fieldId: FieldId): Promise<CadastralParcel[]>;
  findByTerytAndObreb(terytGminy: string, obreb: string): Promise<CadastralParcel[]>;
}
