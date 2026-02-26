import type { FieldId } from '@meteotrack/shared-kernel';
import type { BoundaryRevision } from '../../entities/BoundaryRevision';

export interface BoundaryRevisionRepository {
  save(revision: BoundaryRevision): Promise<void>;
  findByFieldId(fieldId: FieldId): Promise<BoundaryRevision[]>;
  findLatestByFieldId(fieldId: FieldId): Promise<BoundaryRevision | null>;
}
