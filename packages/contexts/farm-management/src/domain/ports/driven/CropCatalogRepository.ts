import type { CropTypeConfig } from '../../entities/CropCatalogConfig';

export interface CropCatalogRepository {
  listCropTypes(): Promise<CropTypeConfig[]>;
  saveCropType(crop: CropTypeConfig): Promise<void>;
  deleteCropType(id: string): Promise<void>;
}
