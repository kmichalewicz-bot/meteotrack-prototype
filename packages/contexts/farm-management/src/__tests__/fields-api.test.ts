import { describe, it, expect, beforeEach } from 'vitest';
import { createFieldId, createFarmId } from '@meteotrack/shared-kernel';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';

import { CreateFieldHandler } from '../application/commands/CreateFieldHandler';
import { UpdateFieldBoundaryHandler } from '../application/commands/UpdateFieldBoundaryHandler';
import { DeleteFieldHandler } from '../application/commands/DeleteFieldHandler';
import { ListFieldsByFarmHandler } from '../application/queries/ListFieldsByFarmHandler';
import { GetFieldDetailHandler } from '../application/queries/GetFieldDetailHandler';
import { FreemiumGuard } from '../application/FreemiumGuard';
import { FreemiumLimitError, FieldNotFoundError } from '../domain/errors';

import {
  InMemoryFieldRepository,
  InMemoryFarmRepository,
  InMemoryBoundaryRevisionRepository,
  InMemoryCropRotationRepository,
  InMemoryCadastralParcelRepository,
  SpyEventPublisher,
} from './mocks';
import {
  TEST_ACCOUNT_ID,
  TEST_FARM_ID,
  TEST_USER_ID,
  TEST_POLYGON,
  TEST_CENTROID,
  makeFarm,
  makeField,
} from './fixtures';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

let fieldRepo: InMemoryFieldRepository;
let farmRepo: InMemoryFarmRepository;
let revisionRepo: InMemoryBoundaryRevisionRepository;
let cropRotationRepo: InMemoryCropRotationRepository;
let cadastralParcelRepo: InMemoryCadastralParcelRepository;
let eventPublisher: SpyEventPublisher;

beforeEach(() => {
  fieldRepo = new InMemoryFieldRepository();
  farmRepo = new InMemoryFarmRepository();
  revisionRepo = new InMemoryBoundaryRevisionRepository();
  cropRotationRepo = new InMemoryCropRotationRepository();
  cadastralParcelRepo = new InMemoryCadastralParcelRepository();
  eventPublisher = new SpyEventPublisher();

  // Seed a default farm
  farmRepo.seed(makeFarm());
});

// ===========================================================================
// CreateField
// ===========================================================================

describe('CreateField', () => {
  it('should create a field and return its id', async () => {
    const handler = new CreateFieldHandler(fieldRepo, farmRepo, eventPublisher);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
      name: 'Pole Zachodnie',
      displayColor: '#4CAF50',
      boundary: TEST_POLYGON,
      boundarySource: 'manual_draw',
      areaHectares: 12.5,
      centroid: TEST_CENTROID,
      createdBy: TEST_USER_ID,
    });

    expect(result.fieldId).toBeDefined();
    expect(typeof (result.fieldId as string)).toBe('string');

    // Verify persisted
    const saved = await fieldRepo.findById(result.fieldId);
    expect(saved).not.toBeNull();
    expect(saved!.name).toBe('Pole Zachodnie');
    expect(saved!.areaHectares).toBe(12.5);
    expect(saved!.status).toBe('active');
  });

  it('should publish a FieldCreated event', async () => {
    const handler = new CreateFieldHandler(fieldRepo, farmRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
      name: 'Nowe pole',
      createdBy: TEST_USER_ID,
    });

    expect(eventPublisher.published.length).toBeGreaterThan(0);
    const event = eventPublisher.published[0];
    expect(event.eventType).toBe('farm-management.field.created');
  });

  it('should increment farm field count', async () => {
    const handler = new CreateFieldHandler(fieldRepo, farmRepo, eventPublisher);
    await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
      name: 'Pole 1',
      areaHectares: 10,
      createdBy: TEST_USER_ID,
    });

    const farm = await farmRepo.findById(TEST_FARM_ID);
    expect(farm!.fieldCount).toBe(1);
    expect(farm!.totalAreaHectares).toBe(10);
  });

  it('should throw FarmNotFoundError for invalid farm', async () => {
    const handler = new CreateFieldHandler(fieldRepo, farmRepo, eventPublisher);
    await expect(
      handler.execute({
        farmId: createFarmId('nonexistent'),
        accountId: TEST_ACCOUNT_ID,
        name: 'Pole',
        createdBy: TEST_USER_ID,
      }),
    ).rejects.toThrow();
  });
});

// ===========================================================================
// UpdateFieldBoundary
// ===========================================================================

describe('UpdateFieldBoundary', () => {
  it('should update boundary and create a revision', async () => {
    // Seed a field
    const field = makeField();
    await fieldRepo.save(field);

    const newBoundary: GeoPolygon = {
      type: 'Polygon',
      coordinates: [
        [
          [18.51, 54.31],
          [18.61, 54.31],
          [18.61, 54.41],
          [18.51, 54.41],
          [18.51, 54.31],
        ],
      ],
    } as unknown as GeoPolygon;

    const newCentroid: GeoPoint = { latitude: 54.36, longitude: 18.56 };

    const handler = new UpdateFieldBoundaryHandler(
      fieldRepo,
      revisionRepo,
      eventPublisher,
    );

    await handler.execute({
      fieldId: field.id,
      accountId: TEST_ACCOUNT_ID,
      boundary: newBoundary,
      source: 'manual_draw',
      areaHectares: 15.0,
      centroid: newCentroid,
      reason: 'Korekta granic',
      updatedBy: TEST_USER_ID,
    });

    // Verify updated
    const updated = await fieldRepo.findById(field.id);
    expect(updated!.areaHectares).toBe(15.0);

    // Verify revision created
    const revisions = revisionRepo.getAll();
    expect(revisions.length).toBe(1);
    expect(revisions[0].reason).toBe('Korekta granic');
    expect(revisions[0].areaHectares).toBe(15.0);

    // Verify event
    const events = eventPublisher.published.filter(
      (e) => e.eventType === 'farm-management.field.boundary-updated',
    );
    expect(events.length).toBe(1);
  });

  it('should throw FieldNotFoundError for missing field', async () => {
    const handler = new UpdateFieldBoundaryHandler(
      fieldRepo,
      revisionRepo,
      eventPublisher,
    );

    await expect(
      handler.execute({
        fieldId: createFieldId('ghost'),
        accountId: TEST_ACCOUNT_ID,
        boundary: TEST_POLYGON,
        source: 'manual_draw',
        areaHectares: 10,
        centroid: TEST_CENTROID,
        reason: 'test',
        updatedBy: TEST_USER_ID,
      }),
    ).rejects.toThrow(FieldNotFoundError);
  });
});

// ===========================================================================
// DeleteField
// ===========================================================================

describe('DeleteField', () => {
  it('should archive the field (soft delete)', async () => {
    const field = makeField();
    await fieldRepo.save(field);
    farmRepo.seed(makeFarm());

    // Increment farm counter to match the field
    const farm = await farmRepo.findById(TEST_FARM_ID);
    farm!.incrementFieldCount(field.areaHectares);
    await farmRepo.save(farm!);

    const handler = new DeleteFieldHandler(fieldRepo, farmRepo, eventPublisher);
    await handler.execute({ fieldId: field.id });

    const deleted = await fieldRepo.findById(field.id);
    expect(deleted!.status).toBe('archived');

    // Farm counter should be decremented
    const updatedFarm = await farmRepo.findById(TEST_FARM_ID);
    expect(updatedFarm!.fieldCount).toBe(0);
  });

  it('should publish FieldDeleted event', async () => {
    const field = makeField();
    await fieldRepo.save(field);

    const handler = new DeleteFieldHandler(fieldRepo, farmRepo, eventPublisher);
    await handler.execute({ fieldId: field.id });

    const deleteEvents = eventPublisher.published.filter(
      (e) => e.eventType === 'farm-management.field.deleted',
    );
    expect(deleteEvents.length).toBe(1);
  });
});

// ===========================================================================
// ListFields
// ===========================================================================

describe('ListFields', () => {
  it('should return fields for a farm', async () => {
    // Create 3 fields
    for (let i = 0; i < 3; i++) {
      const f = makeField({
        id: createFieldId(`field-${i}`),
        name: `Pole ${i}`,
      });
      await fieldRepo.save(f);
    }

    const handler = new ListFieldsByFarmHandler(fieldRepo);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
    });

    expect(result.length).toBe(3);
    expect(result[0]).toHaveProperty('id');
    expect(result[0]).toHaveProperty('name');
    expect(result[0]).toHaveProperty('areaHectares');
  });

  it('should not return archived fields', async () => {
    const active = makeField({ id: createFieldId('active-1'), name: 'Active' });
    await fieldRepo.save(active);

    const archived = makeField({ id: createFieldId('archived-1'), name: 'Archived' });
    archived.delete();
    await fieldRepo.save(archived);

    const handler = new ListFieldsByFarmHandler(fieldRepo);
    const result = await handler.execute({
      farmId: TEST_FARM_ID,
      accountId: TEST_ACCOUNT_ID,
    });

    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Active');
  });
});

// ===========================================================================
// GetFieldDetail
// ===========================================================================

describe('GetFieldDetail', () => {
  it('should return full field detail with crop rotations', async () => {
    const field = makeField();
    await fieldRepo.save(field);

    const handler = new GetFieldDetailHandler(
      fieldRepo,
      cropRotationRepo,
      revisionRepo,
      cadastralParcelRepo,
    );

    const detail = await handler.execute({
      fieldId: field.id,
    });

    expect(detail).not.toBeNull();
    expect(detail!.id).toBe(field.id);
    expect(detail!.name).toBe('Pole Zachodnie');
    expect(detail!.cropHistory).toEqual([]);
    expect(detail!.boundaryRevisionCount).toBe(0);
  });

  it('should throw for nonexistent field', async () => {
    const handler = new GetFieldDetailHandler(
      fieldRepo,
      cropRotationRepo,
      revisionRepo,
      cadastralParcelRepo,
    );

    await expect(
      handler.execute({ fieldId: createFieldId('nope') }),
    ).rejects.toThrow(FieldNotFoundError);
  });
});

// ===========================================================================
// FreemiumGuard
// ===========================================================================

describe('FreemiumGuard', () => {
  it('should allow adding fields within limits', async () => {
    const guard = new FreemiumGuard(fieldRepo, {
      maxFields: 10,
      maxHa: 100,
    });

    // Should not throw
    await guard.assertCanAddFields(TEST_ACCOUNT_ID, 1, 10);
  });

  it('should throw when field count limit exceeded', async () => {
    // Seed 10 fields
    for (let i = 0; i < 10; i++) {
      await fieldRepo.save(
        makeField({
          id: createFieldId(`f-${i}`),
          areaHectares: 5,
        }),
      );
    }

    const guard = new FreemiumGuard(fieldRepo, {
      maxFields: 10,
      maxHa: 1000,
    });

    await expect(
      guard.assertCanAddFields(TEST_ACCOUNT_ID, 1, 5),
    ).rejects.toThrow(FreemiumLimitError);
  });

  it('should throw when area limit exceeded', async () => {
    await fieldRepo.save(
      makeField({ areaHectares: 95 }),
    );

    const guard = new FreemiumGuard(fieldRepo, {
      maxFields: 100,
      maxHa: 100,
    });

    await expect(
      guard.assertCanAddFields(TEST_ACCOUNT_ID, 1, 10),
    ).rejects.toThrow(FreemiumLimitError);
  });

  it('should return correct usage stats', async () => {
    await fieldRepo.save(makeField({ id: createFieldId('f-1'), areaHectares: 20 }));
    await fieldRepo.save(makeField({ id: createFieldId('f-2'), areaHectares: 30 }));

    const guard = new FreemiumGuard(fieldRepo, {
      maxFields: 10,
      maxHa: 100,
    });

    const usage = await guard.getUsage(TEST_ACCOUNT_ID);
    expect(usage.fieldCount).toBe(2);
    expect(usage.totalHa).toBe(50);
    expect(usage.fieldsRemaining).toBe(8);
    expect(usage.haRemaining).toBe(50);
  });
});
