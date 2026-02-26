/**
 * In-memory repository implementations for testing.
 *
 * These mock the Firestore layer so handlers can be tested
 * without a running database.
 */

import type {
  FieldId,
  FarmId,
  AccountId,
  CadastralParcelId,
  CropRotationEntryId,
  FieldFarmAssignmentId,
  BoundaryRevisionId,
  InventoryItemId,
  ProductId,
  StockMovementId,
  StorageLocationId,
  RefuelingId,
  TreatmentId,
  TreatmentTypeId,
  TreatmentTemplateId,
} from '@meteotrack/shared-kernel';
import { Field } from '../domain/entities/Field';
import { Farm } from '../domain/entities/Farm';
import { CadastralParcel } from '../domain/entities/CadastralParcel';
import { CropRotationEntry } from '../domain/entities/CropRotationEntry';
import { BoundaryRevision } from '../domain/entities/BoundaryRevision';
import { FieldFarmAssignment } from '../domain/entities/FieldFarmAssignment';
import { InventoryItem } from '../domain/entities/InventoryItem';
import type { ProductCategory } from '../domain/entities/InventoryItem';
import { StockMovement } from '../domain/entities/StockMovement';
import { StorageLocation } from '../domain/entities/StorageLocation';
import { Refueling } from '../domain/entities/Refueling';
import { Treatment } from '../domain/entities/Treatment';
import type { TreatmentStatus, TreatmentCategory } from '../domain/entities/Treatment';
import { TreatmentType } from '../domain/entities/TreatmentType';
import { TreatmentTemplate } from '../domain/entities/TreatmentTemplate';
import type { FieldRepository } from '../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../domain/ports/driven/FarmRepository';
import type { CadastralParcelRepository } from '../domain/ports/driven/CadastralParcelRepository';
import type { CropRotationRepository } from '../domain/ports/driven/CropRotationRepository';
import type { BoundaryRevisionRepository } from '../domain/ports/driven/BoundaryRevisionRepository';
import type { FieldFarmAssignmentRepository } from '../domain/ports/driven/FieldFarmAssignmentRepository';
import type { EventPublisherPort } from '../domain/ports/driven/EventPublisherPort';
import type { InventoryRepository } from '../domain/ports/driven/InventoryRepository';
import type { StockMovementRepository } from '../domain/ports/driven/StockMovementRepository';
import type { StorageLocationRepository } from '../domain/ports/driven/StorageLocationRepository';
import type { RefuelingRepository } from '../domain/ports/driven/RefuelingRepository';
import type { TreatmentRepository } from '../domain/ports/driven/TreatmentRepository';
import type { TreatmentTypeRepository } from '../domain/ports/driven/TreatmentTypeRepository';
import type { TreatmentTemplateRepository } from '../domain/ports/driven/TreatmentTemplateRepository';
import type { FarmManagementDomainEvent } from '../domain/events';

// ---------------------------------------------------------------------------
// InMemoryFieldRepository
// ---------------------------------------------------------------------------

export class InMemoryFieldRepository implements FieldRepository {
  private store = new Map<string, Field>();

  async findById(id: FieldId): Promise<Field | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(field: Field): Promise<void> {
    this.store.set(field.id as string, field);
  }

  async delete(id: FieldId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(farmId: FarmId): Promise<Field[]> {
    return [...this.store.values()].filter(
      (f) => f.farmId === farmId && f.status !== 'archived',
    );
  }

  async findByAccountId(accountId: AccountId): Promise<Field[]> {
    return [...this.store.values()].filter(
      (f) => f.accountId === accountId,
    );
  }

  async countByFarmId(farmId: FarmId): Promise<number> {
    return (await this.findByFarmId(farmId)).length;
  }

  async countByAccountId(accountId: AccountId): Promise<number> {
    return (await this.findByAccountId(accountId)).length;
  }

  async totalAreaByAccountId(accountId: AccountId): Promise<number> {
    const fields = await this.findByAccountId(accountId);
    return fields
      .filter((f) => f.status === 'active')
      .reduce((sum, f) => sum + f.areaHectares, 0);
  }

  async findByLocation(
    _latitude: number,
    _longitude: number,
  ): Promise<Field[]> {
    return [];
  }

  // Test helper
  getAll(): Field[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryFarmRepository
// ---------------------------------------------------------------------------

export class InMemoryFarmRepository implements FarmRepository {
  private store = new Map<string, Farm>();

  async findById(id: FarmId): Promise<Farm | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(farm: Farm): Promise<void> {
    this.store.set(farm.id as string, farm);
  }

  async delete(id: FarmId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByAccountId(accountId: AccountId): Promise<Farm[]> {
    return [...this.store.values()].filter(
      (f) => f.accountId === accountId && f.status === 'active',
    );
  }

  async findByProducerCode(producerCode: string): Promise<Farm | null> {
    return (
      [...this.store.values()].find(
        (f) => f.producerCode === producerCode,
      ) ?? null
    );
  }

  // Test helper
  seed(farm: Farm): void {
    this.store.set(farm.id as string, farm);
  }
}

// ---------------------------------------------------------------------------
// InMemoryCadastralParcelRepository
// ---------------------------------------------------------------------------

export class InMemoryCadastralParcelRepository
  implements CadastralParcelRepository
{
  private store = new Map<string, CadastralParcel>();

  async findById(id: CadastralParcelId): Promise<CadastralParcel | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(parcel: CadastralParcel): Promise<void> {
    this.store.set(parcel.id as string, parcel);
  }

  async delete(id: CadastralParcelId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFullNumber(
    fullNumber: string,
  ): Promise<CadastralParcel | null> {
    return (
      [...this.store.values()].find(
        (p) => p.fullNumber === fullNumber,
      ) ?? null
    );
  }

  async findByFieldId(fieldId: FieldId): Promise<CadastralParcel[]> {
    return [...this.store.values()].filter((p) =>
      p.fieldIds.includes(fieldId),
    );
  }

  async findByTerytAndObreb(
    terytGminy: string,
    obreb: string,
  ): Promise<CadastralParcel[]> {
    return [...this.store.values()].filter(
      (p) => p.terytGminy === terytGminy && p.obreb === obreb,
    );
  }

  getAll(): CadastralParcel[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryCropRotationRepository
// ---------------------------------------------------------------------------

export class InMemoryCropRotationRepository
  implements CropRotationRepository
{
  private store = new Map<string, CropRotationEntry>();

  async save(entry: CropRotationEntry): Promise<void> {
    this.store.set(entry.id as string, entry);
  }

  async findByFieldId(fieldId: FieldId): Promise<CropRotationEntry[]> {
    return [...this.store.values()].filter(
      (e) => e.fieldId === fieldId,
    );
  }

  async findByFieldIdAndYear(
    fieldId: FieldId,
    seasonYear: number,
  ): Promise<CropRotationEntry[]> {
    return [...this.store.values()].filter(
      (e) => e.fieldId === fieldId && e.seasonYear === seasonYear,
    );
  }

  async findCurrentByFieldId(
    fieldId: FieldId,
  ): Promise<CropRotationEntry | null> {
    const currentYear = new Date().getFullYear();
    return (
      [...this.store.values()].find(
        (e) =>
          e.fieldId === fieldId &&
          e.seasonYear === currentYear &&
          e.seasonType === 'main',
      ) ?? null
    );
  }

  async delete(id: CropRotationEntryId): Promise<void> {
    this.store.delete(id as string);
  }

  getAll(): CropRotationEntry[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryBoundaryRevisionRepository
// ---------------------------------------------------------------------------

export class InMemoryBoundaryRevisionRepository
  implements BoundaryRevisionRepository
{
  private store = new Map<string, BoundaryRevision>();

  async save(revision: BoundaryRevision): Promise<void> {
    this.store.set(revision.id as string, revision);
  }

  async findByFieldId(fieldId: FieldId): Promise<BoundaryRevision[]> {
    return [...this.store.values()].filter(
      (r) => r.fieldId === fieldId,
    );
  }

  async findLatestByFieldId(
    fieldId: FieldId,
  ): Promise<BoundaryRevision | null> {
    const revisions = await this.findByFieldId(fieldId);
    if (revisions.length === 0) return null;
    return revisions[revisions.length - 1];
  }

  getAll(): BoundaryRevision[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryFieldFarmAssignmentRepository
// ---------------------------------------------------------------------------

export class InMemoryFieldFarmAssignmentRepository
  implements FieldFarmAssignmentRepository
{
  private store = new Map<string, FieldFarmAssignment>();

  async save(assignment: FieldFarmAssignment): Promise<void> {
    this.store.set(assignment.id as string, assignment);
  }

  async findByFieldId(
    fieldId: FieldId,
  ): Promise<FieldFarmAssignment[]> {
    return [...this.store.values()]
      .filter((a) => a.fieldId === fieldId)
      .sort((a, b) => b.seasonYear - a.seasonYear);
  }

  async findByFarmIdAndYear(
    farmId: FarmId,
    seasonYear: number,
  ): Promise<FieldFarmAssignment[]> {
    return [...this.store.values()].filter(
      (a) => a.farmId === farmId && a.seasonYear === seasonYear,
    );
  }

  async findCurrentByFieldId(
    fieldId: FieldId,
  ): Promise<FieldFarmAssignment | null> {
    const all = await this.findByFieldId(fieldId);
    return all[0] ?? null;
  }

  getAll(): FieldFarmAssignment[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// SpyEventPublisher
// ---------------------------------------------------------------------------

export class SpyEventPublisher implements EventPublisherPort {
  readonly published: FarmManagementDomainEvent[] = [];

  async publish(event: FarmManagementDomainEvent): Promise<void> {
    this.published.push(event);
  }

  async publishMany(
    events: ReadonlyArray<FarmManagementDomainEvent>,
  ): Promise<void> {
    this.published.push(...events);
  }

  clear(): void {
    this.published.length = 0;
  }
}

// ---------------------------------------------------------------------------
// InMemoryInventoryRepository
// ---------------------------------------------------------------------------

export class InMemoryInventoryRepository implements InventoryRepository {
  private store = new Map<string, InventoryItem>();

  async findById(id: InventoryItemId): Promise<InventoryItem | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(item: InventoryItem): Promise<void> {
    this.store.set(item.id as string, item);
  }

  async delete(id: InventoryItemId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(farmId: FarmId): Promise<InventoryItem[]> {
    return [...this.store.values()].filter((i) => i.farmId === farmId);
  }

  async findByFarmAndProduct(farmId: FarmId, productId: ProductId): Promise<InventoryItem | null> {
    return (
      [...this.store.values()].find(
        (i) => i.farmId === farmId && i.productId === productId,
      ) ?? null
    );
  }

  async findByFarmAndCategory(farmId: FarmId, category: ProductCategory): Promise<InventoryItem[]> {
    return [...this.store.values()].filter(
      (i) => i.farmId === farmId && i.category === category,
    );
  }

  seed(item: InventoryItem): void {
    this.store.set(item.id as string, item);
  }
}

// ---------------------------------------------------------------------------
// InMemoryStockMovementRepository
// ---------------------------------------------------------------------------

export class InMemoryStockMovementRepository implements StockMovementRepository {
  private store = new Map<string, StockMovement>();

  async findById(id: StockMovementId): Promise<StockMovement | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(movement: StockMovement): Promise<void> {
    this.store.set(movement.id as string, movement);
  }

  async delete(id: StockMovementId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; direction?: 'IN' | 'OUT'; category?: string },
  ): Promise<StockMovement[]> {
    let results = [...this.store.values()].filter((m) => m.farmId === farmId);
    if (options?.direction) {
      results = results.filter((m) => m.direction === options.direction);
    }
    if (options?.category) {
      results = results.filter((m) => m.category === options.category);
    }
    if (options?.limit) {
      results = results.slice(0, options.limit);
    }
    return results;
  }

  getAll(): StockMovement[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryStorageLocationRepository
// ---------------------------------------------------------------------------

export class InMemoryStorageLocationRepository implements StorageLocationRepository {
  private store = new Map<string, StorageLocation>();

  async findById(id: StorageLocationId): Promise<StorageLocation | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(location: StorageLocation): Promise<void> {
    this.store.set(location.id as string, location);
  }

  async delete(id: StorageLocationId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(farmId: FarmId): Promise<StorageLocation[]> {
    return [...this.store.values()].filter((l) => l.farmId === farmId);
  }

  async findTanksByFarmId(farmId: FarmId): Promise<StorageLocation[]> {
    return [...this.store.values()].filter(
      (l) => l.farmId === farmId && l.locationType === 'TANK',
    );
  }

  seed(location: StorageLocation): void {
    this.store.set(location.id as string, location);
  }
}

// ---------------------------------------------------------------------------
// InMemoryRefuelingRepository
// ---------------------------------------------------------------------------

export class InMemoryRefuelingRepository implements RefuelingRepository {
  private store = new Map<string, Refueling>();

  async findById(id: RefuelingId): Promise<Refueling | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(refueling: Refueling): Promise<void> {
    this.store.set(refueling.id as string, refueling);
  }

  async delete(id: RefuelingId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(
    farmId: FarmId,
    options?: { limit?: number; tankId?: string },
  ): Promise<Refueling[]> {
    let results = [...this.store.values()].filter((r) => r.farmId === farmId);
    if (options?.tankId) {
      results = results.filter((r) => (r.tankId as string) === options.tankId);
    }
    if (options?.limit) {
      results = results.slice(0, options.limit);
    }
    return results;
  }

  getAll(): Refueling[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryTreatmentRepository
// ---------------------------------------------------------------------------

export class InMemoryTreatmentRepository implements TreatmentRepository {
  private store = new Map<string, Treatment>();

  async findById(id: TreatmentId): Promise<Treatment | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(treatment: Treatment): Promise<void> {
    this.store.set(treatment.id as string, treatment);
  }

  async delete(id: TreatmentId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(farmId: FarmId): Promise<Treatment[]> {
    return [...this.store.values()].filter((t) => t.farmId === farmId);
  }

  async findByFieldId(fieldId: FieldId): Promise<Treatment[]> {
    return [...this.store.values()].filter((t) =>
      t.fieldIds.includes(fieldId),
    );
  }

  async findByFarmAndStatus(farmId: FarmId, status: TreatmentStatus): Promise<Treatment[]> {
    return [...this.store.values()].filter(
      (t) => t.farmId === farmId && t.status === status,
    );
  }

  async findByFarmAndSeason(farmId: FarmId, seasonYear: number): Promise<Treatment[]> {
    return [...this.store.values()].filter(
      (t) => t.farmId === farmId && t.seasonYear === seasonYear,
    );
  }

  async findByFarmSeasonAndCategory(
    farmId: FarmId,
    seasonYear: number,
    category: TreatmentCategory,
  ): Promise<Treatment[]> {
    return [...this.store.values()].filter(
      (t) =>
        t.farmId === farmId &&
        t.seasonYear === seasonYear &&
        t.category === category,
    );
  }

  seed(treatment: Treatment): void {
    this.store.set(treatment.id as string, treatment);
  }

  getAll(): Treatment[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryTreatmentTypeRepository
// ---------------------------------------------------------------------------

export class InMemoryTreatmentTypeRepository implements TreatmentTypeRepository {
  private store = new Map<string, TreatmentType>();

  async findById(id: TreatmentTypeId): Promise<TreatmentType | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(type: TreatmentType): Promise<void> {
    this.store.set(type.id as string, type);
  }

  async delete(id: TreatmentTypeId): Promise<void> {
    this.store.delete(id as string);
  }

  async findSystemDefaults(): Promise<TreatmentType[]> {
    return [...this.store.values()].filter((t) => t.farmId === null);
  }

  async findByFarmId(farmId: FarmId): Promise<TreatmentType[]> {
    return [...this.store.values()].filter((t) => t.farmId === farmId);
  }

  async findActiveByFarm(farmId: FarmId): Promise<TreatmentType[]> {
    return [...this.store.values()].filter(
      (t) => t.isActive && (t.farmId === null || t.farmId === farmId),
    );
  }

  async findByCategory(category: TreatmentCategory): Promise<TreatmentType[]> {
    return [...this.store.values()].filter((t) => t.category === category);
  }

  seed(type: TreatmentType): void {
    this.store.set(type.id as string, type);
  }

  getAll(): TreatmentType[] {
    return [...this.store.values()];
  }
}

// ---------------------------------------------------------------------------
// InMemoryTreatmentTemplateRepository
// ---------------------------------------------------------------------------

export class InMemoryTreatmentTemplateRepository implements TreatmentTemplateRepository {
  private store = new Map<string, TreatmentTemplate>();

  async findById(id: TreatmentTemplateId): Promise<TreatmentTemplate | null> {
    return this.store.get(id as string) ?? null;
  }

  async save(template: TreatmentTemplate): Promise<void> {
    this.store.set(template.id as string, template);
  }

  async delete(id: TreatmentTemplateId): Promise<void> {
    this.store.delete(id as string);
  }

  async findByFarmId(farmId: FarmId): Promise<TreatmentTemplate[]> {
    return [...this.store.values()].filter((t) => t.farmId === farmId);
  }

  async findByFarmAndType(farmId: FarmId, typeId: TreatmentTypeId): Promise<TreatmentTemplate[]> {
    return [...this.store.values()].filter(
      (t) => t.farmId === farmId && t.treatmentTypeId === typeId,
    );
  }

  seed(template: TreatmentTemplate): void {
    this.store.set(template.id as string, template);
  }

  getAll(): TreatmentTemplate[] {
    return [...this.store.values()];
  }
}
