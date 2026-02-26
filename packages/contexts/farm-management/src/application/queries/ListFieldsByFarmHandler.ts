import type { FarmId, AccountId, GeoPolygon } from '@meteotrack/shared-kernel';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';

export interface ListFieldsByFarmQuery {
  farmId: FarmId;
  accountId: AccountId;
}

export interface FieldListItem {
  id: string;
  farmId: string;
  name: string;
  displayColor: string;
  status: string;
  areaHectares: number;
  currentCropName: string | null;
  currentCropVariety: string | null;
  boundarySource: string | null;
  centroid: { latitude: number; longitude: number } | null;
  hasBoundary: boolean;
  boundary: GeoPolygon | null;
}

export class ListFieldsByFarmHandler {
  constructor(private readonly fieldRepo: FieldRepository) {}

  async execute(query: ListFieldsByFarmQuery): Promise<FieldListItem[]> {
    const fields = await this.fieldRepo.findByFarmId(query.farmId);

    return fields
      .filter((f) => f.status !== 'archived')
      .map((f) => ({
        id: f.id as string,
        farmId: f.farmId as string,
        name: f.name,
        displayColor: f.displayColor,
        status: f.status,
        areaHectares: f.areaHectares,
        currentCropName: f.currentCropName,
        currentCropVariety: f.currentCropVariety,
        boundarySource: f.boundarySource,
        centroid: f.centroid,
        hasBoundary: f.boundary !== null,
        boundary: f.boundary,
      }));
  }
}
