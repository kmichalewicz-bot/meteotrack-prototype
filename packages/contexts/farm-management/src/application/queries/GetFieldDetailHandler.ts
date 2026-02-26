import type { FieldId } from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { CropRotationRepository } from '../../domain/ports/driven/CropRotationRepository';
import type { BoundaryRevisionRepository } from '../../domain/ports/driven/BoundaryRevisionRepository';
import type { CadastralParcelRepository } from '../../domain/ports/driven/CadastralParcelRepository';
import { FieldNotFoundError } from '../../domain/errors';

export interface GetFieldDetailQuery {
  fieldId: FieldId;
}

export interface FieldDetailResult {
  id: string;
  farmId: string;
  accountId: string;
  name: string;
  displayColor: string;
  status: string;
  boundary: GeoPolygon | null;
  boundarySource: string | null;
  areaHectares: number;
  centroid: GeoPoint | null;
  soilCategory: string | null;
  currentCropName: string | null;
  currentCropVariety: string | null;
  previousCropName: string | null;
  formalDesignations: Array<{
    seasonYear: number;
    designation: string;
    applicationId: string | null;
  }>;
  cropHistory: Array<{
    id: string;
    seasonYear: number;
    seasonType: string;
    cropName: string;
    cropVariety: string | null;
    yieldTonnesPerHa: number | null;
  }>;
  boundaryRevisionCount: number;
  cadastralParcels: Array<{
    id: string;
    fullNumber: string;
    areaHectares: number | null;
  }>;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

export class GetFieldDetailHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly cropRotationRepo: CropRotationRepository,
    private readonly revisionRepo: BoundaryRevisionRepository,
    private readonly cadastralParcelRepo: CadastralParcelRepository,
  ) {}

  async execute(query: GetFieldDetailQuery): Promise<FieldDetailResult> {
    const field = await this.fieldRepo.findById(query.fieldId);
    if (!field) {
      throw new FieldNotFoundError(query.fieldId as string);
    }

    // Load related data in parallel
    const [cropEntries, revisions, cadastralParcels] = await Promise.all([
      this.cropRotationRepo.findByFieldId(query.fieldId),
      this.revisionRepo.findByFieldId(query.fieldId),
      Promise.all(
        field.cadastralParcelIds.map((pid) =>
          this.cadastralParcelRepo.findById(pid),
        ),
      ),
    ]);

    return {
      id: field.id as string,
      farmId: field.farmId as string,
      accountId: field.accountId as string,
      name: field.name,
      displayColor: field.displayColor,
      status: field.status,
      boundary: field.boundary,
      boundarySource: field.boundarySource,
      areaHectares: field.areaHectares,
      centroid: field.centroid,
      soilCategory: field.soilCategory,
      currentCropName: field.currentCropName,
      currentCropVariety: field.currentCropVariety,
      previousCropName: field.previousCropName,
      formalDesignations: field.formalDesignations as Array<{
        seasonYear: number;
        designation: string;
        applicationId: string | null;
      }>,
      cropHistory: cropEntries.map((e) => ({
        id: e.id as string,
        seasonYear: e.seasonYear,
        seasonType: e.seasonType,
        cropName: e.cropName,
        cropVariety: e.cropVariety,
        yieldTonnesPerHa: e.yieldTonnesPerHa,
      })),
      boundaryRevisionCount: revisions.length,
      cadastralParcels: cadastralParcels
        .filter((p): p is NonNullable<typeof p> => p !== null)
        .map((p) => ({
          id: p.id as string,
          fullNumber: p.fullNumber,
          areaHectares: p.areaHectares,
        })),
      createdAt: field.createdAt as { seconds: number; nanoseconds: number },
      updatedAt: field.updatedAt as { seconds: number; nanoseconds: number },
    };
  }
}
