import type { CropRotationEntryId, FieldId } from '@meteotrack/shared-kernel';
import type { CropRotationEntry } from '../../entities/CropRotationEntry';

export interface CropRotationRepository {
  save(entry: CropRotationEntry): Promise<void>;
  findByFieldId(fieldId: FieldId): Promise<CropRotationEntry[]>;
  findByFieldIdAndYear(fieldId: FieldId, seasonYear: number): Promise<CropRotationEntry[]>;
  findCurrentByFieldId(fieldId: FieldId): Promise<CropRotationEntry | null>;
  delete(id: CropRotationEntryId): Promise<void>;
}
