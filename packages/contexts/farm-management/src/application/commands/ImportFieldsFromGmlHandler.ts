import {
  createFieldId,
  createFarmId,
  createCadastralParcelId,
  createCropRotationEntryId,
  createBoundaryRevisionId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type { AccountId, FarmId, FieldId } from '@meteotrack/shared-kernel';
import { Field } from '../../domain/entities/Field';
import { CadastralParcel } from '../../domain/entities/CadastralParcel';
import { CropRotationEntry } from '../../domain/entities/CropRotationEntry';
import { BoundaryRevision } from '../../domain/entities/BoundaryRevision';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { FieldRepository } from '../../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { CadastralParcelRepository } from '../../domain/ports/driven/CadastralParcelRepository';
import type { CropRotationRepository } from '../../domain/ports/driven/CropRotationRepository';
import type { BoundaryRevisionRepository } from '../../domain/ports/driven/BoundaryRevisionRepository';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { FarmNotFoundError, GmlParseError } from '../../domain/errors';
import { FreemiumGuard } from '../FreemiumGuard';
import { parseGmlFile } from '../../infrastructure/external/GmlParser';
import type {
  GmlImportResult,
  GmlDzialkaReferencyjna,
  GmlUprawa,
} from '../../infrastructure/external/GmlParser';
import { Farm } from '../../domain/entities/Farm';

// ---------------------------------------------------------------------------
// Command / Result
// ---------------------------------------------------------------------------

export interface ImportFieldsFromGmlCommand {
  /** Raw GML file content (XML string) */
  gmlContent: string;
  /** Original filename for metadata extraction */
  filename?: string;
  /** Account performing the import */
  accountId: AccountId;
  /** User performing the import */
  userId: string;
  /** Optionally override the target farm (if not, auto-detect from producer code) */
  targetFarmId?: FarmId;
}

export interface ImportSuccessResult {
  status: 'imported';
  /** Number of fields created from uprawy */
  fieldsCreated: number;
  /** Number of cadastral parcels upserted from dzialkiReferencyjne */
  parcelsUpserted: number;
  /** Number of crop rotation entries recorded */
  cropRotationsRecorded: number;
  /** IDs of created fields */
  fieldIds: string[];
  /** Parsed metadata */
  kodProducenta: string;
  rokKampanii: number;
  /** Warnings (non-fatal issues) */
  warnings: string[];
  /** True when farm was auto-created from GML metadata */
  farmAutoCreated: boolean;
  /** True when producer code was auto-linked to existing farm */
  producerCodeAutoLinked: boolean;
  /** Name of the farm used for import */
  farmName: string | undefined;
}

export interface FarmSelectionRequiredResult {
  status: 'farm_selection_required';
  kodProducenta: string;
  rokKampanii: number;
  /** Farms belonging to the account — user must pick one */
  farms: Array<{ id: string; name: string; producerCode: string | null }>;
}

export type ImportFieldsFromGmlResult =
  | ImportSuccessResult
  | FarmSelectionRequiredResult;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DISPLAY_COLORS = [
  '#4CAF50', '#FF9800', '#2196F3', '#9C27B0', '#F44336',
  '#00BCD4', '#FFC107', '#795548', '#607D8B', '#E91E63',
];

function pickColor(index: number): string {
  return DISPLAY_COLORS[index % DISPLAY_COLORS.length];
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

export class ImportFieldsFromGmlHandler {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly farmRepo: FarmRepository,
    private readonly cadastralParcelRepo: CadastralParcelRepository,
    private readonly cropRotationRepo: CropRotationRepository,
    private readonly boundaryRevisionRepo: BoundaryRevisionRepository,
    private readonly eventPublisher: EventPublisherPort,
    private readonly freemiumGuard: FreemiumGuard,
  ) {}

  async execute(
    cmd: ImportFieldsFromGmlCommand,
  ): Promise<ImportFieldsFromGmlResult> {
    const warnings: string[] = [];

    // 1. Parse GML
    let gml: GmlImportResult;
    try {
      gml = parseGmlFile(cmd.gmlContent, cmd.filename);
    } catch (err) {
      if (err instanceof GmlParseError) throw err;
      throw new GmlParseError(
        `Unexpected error: ${(err as Error).message}`,
      );
    }

    // 2. Smart farm resolution
    let farmId: FarmId;
    let farmAutoCreated = false;
    let producerCodeAutoLinked = false;
    let resolvedFarmName: string | undefined;

    if (cmd.targetFarmId) {
      // Explicit override
      const farm = await this.farmRepo.findById(cmd.targetFarmId);
      if (!farm) throw new FarmNotFoundError(cmd.targetFarmId as string);
      farmId = cmd.targetFarmId;
      resolvedFarmName = farm.name;

      // Auto-link producer code if farm doesn't have one yet
      if (!farm.producerCode && gml.kodProducenta) {
        farm.updateProducerCode(gml.kodProducenta);
        await this.farmRepo.save(farm);
        producerCodeAutoLinked = true;
      }
    } else {
      // Try auto-detect by producer code
      if (gml.kodProducenta) {
        const farm = await this.farmRepo.findByProducerCode(gml.kodProducenta);
        if (farm) {
          farmId = farm.id;
          resolvedFarmName = farm.name;
        } else {
          // No match — resolve smartly based on account farms
          const resolved = await this.smartResolveFarm(
            cmd.accountId,
            gml,
          );

          if (resolved.status === 'farm_selection_required') {
            return resolved;
          }

          farmId = resolved.farmId;
          farmAutoCreated = resolved.autoCreated;
          producerCodeAutoLinked = resolved.autoLinked;
          resolvedFarmName = resolved.farmName;
        }
      } else {
        // No producer code in file - ask user to pick a farm
        const resolved = await this.smartResolveFarm(
          cmd.accountId,
          gml,
        );

        if (resolved.status === 'farm_selection_required') {
          return resolved;
        }

        farmId = resolved.farmId;
        farmAutoCreated = resolved.autoCreated;
        producerCodeAutoLinked = resolved.autoLinked;
        resolvedFarmName = resolved.farmName;
      }
    }

    // 3. Freemium check
    const newFieldCount = gml.uprawy.length;
    const newAreaHa = gml.uprawy.reduce(
      (sum, u) => sum + u.powierzchniaHa,
      0,
    );
    if (newFieldCount > 0) {
      await this.freemiumGuard.assertCanAddFields(
        cmd.accountId,
        newFieldCount,
        newAreaHa,
      );
    }

    // 4. Upsert cadastral parcels from dzialkiReferencyjne
    let parcelsUpserted = 0;
    for (const dzialka of gml.dzialki) {
      try {
        await this.upsertCadastralParcel(cmd.accountId, dzialka);
        parcelsUpserted++;
      } catch (err) {
        warnings.push(
          `Parcel ${dzialka.fid}: ${(err as Error).message}`,
        );
      }
    }

    // 5. Create fields from uprawy
    const fieldIds: string[] = [];
    let cropRotationsRecorded = 0;
    const allEvents: FarmManagementDomainEvent[] = [];

    for (let i = 0; i < gml.uprawy.length; i++) {
      const uprawa = gml.uprawy[i];
      try {
        const { fieldId, events, hasCrop } = await this.createFieldFromUprawa(
          cmd.accountId,
          cmd.userId,
          farmId,
          uprawa,
          gml.rokKampanii,
          i,
        );
        fieldIds.push(fieldId as string);
        allEvents.push(...events);
        if (hasCrop) cropRotationsRecorded++;
      } catch (err) {
        warnings.push(
          `Uprawa ${uprawa.fid} (${uprawa.roslinaUprawna}): ${(err as Error).message}`,
        );
      }
    }

    // 6. Publish accumulated events
    if (allEvents.length > 0) {
      await this.eventPublisher.publishMany(allEvents);
    }

    return {
      status: 'imported' as const,
      fieldsCreated: fieldIds.length,
      parcelsUpserted,
      cropRotationsRecorded,
      fieldIds,
      kodProducenta: gml.kodProducenta,
      rokKampanii: gml.rokKampanii,
      warnings,
      farmAutoCreated,
      producerCodeAutoLinked,
      farmName: resolvedFarmName,
    };
  }

  // -------------------------------------------------------------------------
  // Smart farm resolution
  // -------------------------------------------------------------------------

  private async smartResolveFarm(
    accountId: AccountId,
    gml: GmlImportResult,
  ): Promise<
    | FarmSelectionRequiredResult
    | { status: 'resolved'; farmId: FarmId; farmName: string; autoCreated: boolean; autoLinked: boolean }
  > {
    const accountFarms = await this.farmRepo.findByAccountId(accountId);

    if (accountFarms.length === 0) {
      // 0 farms → auto-create from GML metadata
      const farmName = gml.kodProducenta
        ? `Gospodarstwo ${gml.kodProducenta}`
        : `Gospodarstwo (import ${new Date().toLocaleDateString('pl-PL')})`;
      const newFarm = Farm.create({
        id: createFarmId(crypto.randomUUID()),
        accountId,
        name: farmName,
        producerCode: gml.kodProducenta || null,
      });
      await this.farmRepo.save(newFarm);

      return {
        status: 'resolved',
        farmId: newFarm.id,
        farmName: newFarm.name,
        autoCreated: true,
        autoLinked: false,
      };
    }

    if (accountFarms.length === 1) {
      // 1 farm → auto-link producer code (if present) and use it
      const farm = accountFarms[0];
      const didAutoLink = !farm.producerCode && !!gml.kodProducenta;
      if (didAutoLink) {
        farm.updateProducerCode(gml.kodProducenta);
        await this.farmRepo.save(farm);
      }

      return {
        status: 'resolved',
        farmId: farm.id,
        farmName: farm.name,
        autoCreated: false,
        autoLinked: didAutoLink,
      };
    }

    // N farms → ask user to pick
    return {
      status: 'farm_selection_required',
      kodProducenta: gml.kodProducenta,
      rokKampanii: gml.rokKampanii,
      farms: accountFarms.map((f) => ({
        id: f.id as string,
        name: f.name,
        producerCode: f.producerCode,
      })),
    };
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async upsertCadastralParcel(
    accountId: AccountId,
    dzialka: GmlDzialkaReferencyjna,
  ): Promise<void> {
    const existing =
      await this.cadastralParcelRepo.findByFullNumber(dzialka.fid);

    if (existing) {
      // Update boundary from GML
      existing.updateBoundary(dzialka.boundaryWgs84, dzialka.powierzchniaHa);
      await this.cadastralParcelRepo.save(existing);
    } else {
      const parcel = CadastralParcel.create({
        id: createCadastralParcelId(dzialka.fid),
        fullNumber: dzialka.fid,
        terytGminy: dzialka.terytGminy,
        obreb: dzialka.obreb,
        nrDzialki: dzialka.nrDzialki,
        boundary: dzialka.boundaryWgs84,
        areaHectares: dzialka.powierzchniaHa,
      });
      await this.cadastralParcelRepo.save(parcel);
    }
  }

  private async createFieldFromUprawa(
    accountId: AccountId,
    userId: string,
    farmId: FarmId,
    uprawa: GmlUprawa,
    rokKampanii: number,
    index: number,
  ): Promise<{
    fieldId: FieldId;
    events: FarmManagementDomainEvent[];
    hasCrop: boolean;
  }> {
    const fieldId = createFieldId(crypto.randomUUID());
    const now = createTimestamp();

    // Create field
    const field = Field.create({
      id: fieldId,
      farmId,
      accountId,
      name: uprawa.roslinaUprawna
        ? `${uprawa.oznaczenie} – ${uprawa.roslinaUprawna}`
        : uprawa.oznaczenie || `Pole ${index + 1}`,
      displayColor: pickColor(index),
      boundary: uprawa.boundaryWgs84,
      boundarySource: 'gml_import',
      areaHectares: uprawa.powierzchniaHa,
      centroid: uprawa.centroid,
      createdBy: userId,
    });

    // Add formal designation
    if (uprawa.oznaczenie) {
      field.addFormalDesignation({
        seasonYear: rokKampanii,
        designation: uprawa.oznaczenie,
        applicationId: null,
      });
    }

    await this.fieldRepo.save(field);

    // Create boundary revision (audit)
    const revision = BoundaryRevision.create({
      id: createBoundaryRevisionId(crypto.randomUUID()),
      fieldId,
      boundary: uprawa.boundaryWgs84,
      source: 'gml_import',
      areaHectares: uprawa.powierzchniaHa,
      reason: `GML import – kampania ${rokKampanii}`,
      createdAt: now,
      createdBy: userId,
    });
    await this.boundaryRevisionRepo.save(revision);

    // Create crop rotation entry
    let hasCrop = false;
    if (uprawa.roslinaUprawna) {
      const entryId = createCropRotationEntryId(crypto.randomUUID());
      const cropEntry = CropRotationEntry.create({
        id: entryId,
        fieldId,
        seasonYear: rokKampanii,
        seasonType: 'main',
        cropName: uprawa.roslinaUprawna,
        cropVariety: null,
        capCompliant: !uprawa.czyNiezgloszona,
      });
      await this.cropRotationRepo.save(cropEntry);

      // Update denormalized crop on field
      field.updateCrop(uprawa.roslinaUprawna, null, entryId);
      await this.fieldRepo.save(field);
      hasCrop = true;
    }

    // Increment farm counter
    const farm = await this.farmRepo.findById(farmId);
    if (farm) {
      farm.incrementFieldCount(uprawa.powierzchniaHa);
      await this.farmRepo.save(farm);
    }

    const events = field.clearDomainEvents() as unknown as FarmManagementDomainEvent[];
    return { fieldId, events, hasCrop };
  }
}
