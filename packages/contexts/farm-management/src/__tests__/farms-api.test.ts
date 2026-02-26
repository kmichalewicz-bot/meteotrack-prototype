import { describe, it, expect, beforeEach } from 'vitest';
import { createFieldId, createFarmId } from '@meteotrack/shared-kernel';

import { CreateFarmHandler } from '../application/commands/CreateFarmHandler';
import { AssignFieldToFarmHandler } from '../application/commands/AssignFieldToFarmHandler';
import { RecordCropRotationHandler } from '../application/commands/RecordCropRotationHandler';
import { ListFarmsHandler } from '../application/queries/ListFarmsHandler';

import {
  InMemoryFieldRepository,
  InMemoryFarmRepository,
  InMemoryFieldFarmAssignmentRepository,
  InMemoryCropRotationRepository,
  SpyEventPublisher,
} from './mocks';
import {
  TEST_ACCOUNT_ID,
  TEST_FARM_ID,
  TEST_USER_ID,
  makeFarm,
  makeField,
} from './fixtures';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

let fieldRepo: InMemoryFieldRepository;
let farmRepo: InMemoryFarmRepository;
let assignmentRepo: InMemoryFieldFarmAssignmentRepository;
let cropRotationRepo: InMemoryCropRotationRepository;
let eventPublisher: SpyEventPublisher;

beforeEach(() => {
  fieldRepo = new InMemoryFieldRepository();
  farmRepo = new InMemoryFarmRepository();
  assignmentRepo = new InMemoryFieldFarmAssignmentRepository();
  cropRotationRepo = new InMemoryCropRotationRepository();
  eventPublisher = new SpyEventPublisher();
});

// ===========================================================================
// CreateFarm
// ===========================================================================

describe('CreateFarm', () => {
  it('should create a farm and return its id', async () => {
    const handler = new CreateFarmHandler(farmRepo, eventPublisher);
    const result = await handler.execute({
      accountId: TEST_ACCOUNT_ID,
      name: 'Gospodarstwo Kowalski',
      producerCode: '068297014',
    });

    expect(result.farmId).toBeDefined();

    const farm = await farmRepo.findById(result.farmId);
    expect(farm).not.toBeNull();
    expect(farm!.name).toBe('Gospodarstwo Kowalski');
    expect(farm!.producerCode).toBe('068297014');
    expect(farm!.status).toBe('active');
  });

  it('should create a farm without producer code', async () => {
    const handler = new CreateFarmHandler(farmRepo, eventPublisher);
    const result = await handler.execute({
      accountId: TEST_ACCOUNT_ID,
      name: 'Gospodarstwo bez kodu',
    });

    const farm = await farmRepo.findById(result.farmId);
    expect(farm!.producerCode).toBeNull();
  });

  it('should publish FarmCreated event', async () => {
    const handler = new CreateFarmHandler(farmRepo, eventPublisher);
    await handler.execute({
      accountId: TEST_ACCOUNT_ID,
      name: 'Test Farm',
    });

    expect(eventPublisher.published.length).toBeGreaterThan(0);
    expect(eventPublisher.published[0].eventType).toBe(
      'farm-management.farm.created',
    );
  });
});

// ===========================================================================
// ListFarms
// ===========================================================================

describe('ListFarms', () => {
  it('should return all active farms for an account', async () => {
    farmRepo.seed(makeFarm({ id: createFarmId('farm-1'), name: 'Gospodarstwo A' }));
    farmRepo.seed(makeFarm({ id: createFarmId('farm-2'), name: 'Gospodarstwo B' }));

    const handler = new ListFarmsHandler(farmRepo);
    const result = await handler.execute({ accountId: TEST_ACCOUNT_ID });

    expect(result.length).toBe(2);
    expect(result.map((f) => f.name)).toContain('Gospodarstwo A');
    expect(result.map((f) => f.name)).toContain('Gospodarstwo B');
  });

  it('should return empty array for account with no farms', async () => {
    const handler = new ListFarmsHandler(farmRepo);
    const result = await handler.execute({ accountId: TEST_ACCOUNT_ID });

    expect(result).toEqual([]);
  });
});

// ===========================================================================
// AssignFieldToFarm
// ===========================================================================

describe('AssignFieldToFarm', () => {
  it('should reassign a field to a new farm', async () => {
    const farm1 = makeFarm({ id: createFarmId('farm-1'), name: 'Farm 1' });
    const farm2 = makeFarm({ id: createFarmId('farm-2'), name: 'Farm 2' });
    farmRepo.seed(farm1);
    farmRepo.seed(farm2);

    const field = makeField({ farmId: farm1.id });
    await fieldRepo.save(field);

    // Increment farm1 counter
    farm1.incrementFieldCount(field.areaHectares);
    await farmRepo.save(farm1);

    const handler = new AssignFieldToFarmHandler(
      fieldRepo,
      farmRepo,
      assignmentRepo,
      eventPublisher,
    );

    await handler.execute({
      fieldId: field.id,
      newFarmId: farm2.id,
      seasonYear: 2025,
      reason: 'Transfer do kuzyna',
    });

    // Verify field is now on farm2
    const updated = await fieldRepo.findById(field.id);
    expect(updated!.farmId).toBe(farm2.id);

    // Verify assignment record
    const assignments = assignmentRepo.getAll();
    expect(assignments.length).toBe(1);
    expect(assignments[0].farmId).toBe(farm2.id);
    expect(assignments[0].seasonYear).toBe(2025);
    expect(assignments[0].reason).toBe('Transfer do kuzyna');

    // Verify farm counters updated
    const updatedFarm1 = await farmRepo.findById(farm1.id);
    const updatedFarm2 = await farmRepo.findById(farm2.id);
    expect(updatedFarm1!.fieldCount).toBe(0);
    expect(updatedFarm2!.fieldCount).toBe(1);

    // Verify event
    const events = eventPublisher.published.filter(
      (e) => e.eventType === 'farm-management.field.assigned-to-farm',
    );
    expect(events.length).toBe(1);
  });

  it('should throw for nonexistent field', async () => {
    farmRepo.seed(makeFarm());
    const handler = new AssignFieldToFarmHandler(
      fieldRepo,
      farmRepo,
      assignmentRepo,
      eventPublisher,
    );

    await expect(
      handler.execute({
        fieldId: createFieldId('ghost'),
        newFarmId: TEST_FARM_ID,
        seasonYear: 2025,
      }),
    ).rejects.toThrow();
  });
});

// ===========================================================================
// RecordCropRotation
// ===========================================================================

describe('RecordCropRotation', () => {
  it('should record a crop entry and update field denormalized crop', async () => {
    const field = makeField();
    await fieldRepo.save(field);

    const handler = new RecordCropRotationHandler(
      fieldRepo,
      cropRotationRepo,
      eventPublisher,
    );

    const result = await handler.execute({
      fieldId: field.id,
      seasonYear: 2025,
      seasonType: 'main',
      cropName: 'Pszenica ozima',
      cropVariety: 'Artist',
      capCompliant: true,
    });

    expect(result.entryId).toBeDefined();

    // Verify crop rotation persisted
    const entries = cropRotationRepo.getAll();
    expect(entries.length).toBe(1);
    expect(entries[0].cropName).toBe('Pszenica ozima');
    expect(entries[0].cropVariety).toBe('Artist');
    expect(entries[0].seasonYear).toBe(2025);

    // Verify field denormalized crop updated
    const updated = await fieldRepo.findById(field.id);
    expect(updated!.currentCropName).toBe('Pszenica ozima');
    expect(updated!.currentCropVariety).toBe('Artist');

    // Verify event
    const events = eventPublisher.published.filter(
      (e) => e.eventType === 'farm-management.crop-rotation.recorded',
    );
    expect(events.length).toBe(1);
  });

  it('should support cover crops', async () => {
    const field = makeField();
    await fieldRepo.save(field);

    const handler = new RecordCropRotationHandler(
      fieldRepo,
      cropRotationRepo,
      eventPublisher,
    );

    const result = await handler.execute({
      fieldId: field.id,
      seasonYear: 2025,
      seasonType: 'cover',
      cropName: 'Gorczyca biala',
      notes: 'Poplon po pszenicy',
    });

    expect(result.entryId).toBeDefined();
    const entries = cropRotationRepo.getAll();
    expect(entries[0].seasonType).toBe('cover');
    expect(entries[0].notes).toBe('Poplon po pszenicy');
  });
});
