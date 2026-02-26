import { describe, it, expect, beforeEach } from 'vitest';
import { createFarmId } from '@meteotrack/shared-kernel';

import {
  parseGmlFile,
  parseGmlFilename,
  detectGmlType,
} from '../infrastructure/external/GmlParser';
import {
  toWgs84,
  toEpsg2180,
  coordsToWgs84Polygon,
  areaHectaresFromEpsg2180,
} from '../infrastructure/external/coordinateConverter';
import { ImportFieldsFromGmlHandler } from '../application/commands/ImportFieldsFromGmlHandler';
import { GmlParseError } from '../domain/errors';
import { FreemiumGuard } from '../application/FreemiumGuard';

import {
  InMemoryFieldRepository,
  InMemoryFarmRepository,
  InMemoryCadastralParcelRepository,
  InMemoryCropRotationRepository,
  InMemoryBoundaryRevisionRepository,
  SpyEventPublisher,
} from './mocks';
import {
  TEST_ACCOUNT_ID,
  TEST_USER_ID,
  makeFarm,
  GML_UPRAWY_SAMPLE,
  GML_DZIALKI_SAMPLE,
  GML_FILENAME_UPRAWY,
  GML_FILENAME_DZIALKI,
} from './fixtures';

// ===========================================================================
// Coordinate Converter
// ===========================================================================

describe('Coordinate Converter', () => {
  it('should convert EPSG:2180 to WGS84', () => {
    // Central Poland reference point (approx Warsaw)
    const [lng, lat] = toWgs84(500000, 200000);
    // Should be roughly 19° E, 49.5° N (depends on projection)
    expect(lng).toBeGreaterThan(17);
    expect(lng).toBeLessThan(21);
    expect(lat).toBeGreaterThan(48);
    expect(lat).toBeLessThan(56);
  });

  it('should round-trip EPSG:2180 ↔ WGS84', () => {
    const originalE = 500000;
    const originalN = 200000;

    const [lng, lat] = toWgs84(originalE, originalN);
    const [backE, backN] = toEpsg2180(lng, lat);

    expect(backE).toBeCloseTo(originalE, 0);
    expect(backN).toBeCloseTo(originalN, 0);
  });

  it('should convert coords to WGS84 polygon', () => {
    const coords: Array<[number, number]> = [
      [500000, 200000],
      [500100, 200000],
      [500100, 200100],
      [500000, 200100],
      [500000, 200000], // closed ring
    ];

    const polygon = coordsToWgs84Polygon(coords);
    expect(polygon.type).toBe('Polygon');
    expect(polygon.coordinates).toHaveLength(1); // 1 ring
    const ring = polygon.coordinates[0];
    expect(ring.length).toBeGreaterThanOrEqual(5); // at least 4 points + close
  });

  it('should auto-close ring if needed', () => {
    const coords: Array<[number, number]> = [
      [500000, 200000],
      [500100, 200000],
      [500100, 200100],
      [500000, 200100],
      // NOT closed
    ];

    const polygon = coordsToWgs84Polygon(coords);
    const ring = polygon.coordinates[0] as unknown as Array<[number, number]>;
    // First and last should match
    expect(ring[0][0]).toBe(ring[ring.length - 1][0]);
    expect(ring[0][1]).toBe(ring[ring.length - 1][1]);
  });

  it('should throw for too few points', () => {
    expect(() =>
      coordsToWgs84Polygon([
        [500000, 200000],
        [500100, 200000],
      ]),
    ).toThrow();
  });

  it('should calculate area in hectares from EPSG:2180 coords', () => {
    // 100m x 100m square = 10000 m² = 1.0 ha
    const coords: Array<[number, number]> = [
      [500000, 200000],
      [500100, 200000],
      [500100, 200100],
      [500000, 200100],
    ];

    const area = areaHectaresFromEpsg2180(coords);
    expect(area).toBeCloseTo(1.0, 2);
  });
});

// ===========================================================================
// GML Filename Parsing
// ===========================================================================

describe('GML Filename Parsing', () => {
  it('should parse uprawy filename', () => {
    const meta = parseGmlFilename(GML_FILENAME_UPRAWY);
    expect(meta).not.toBeNull();
    expect(meta!.kodProducenta).toBe('068297014');
    expect(meta!.rokKampanii).toBe(2025);
    expect(meta!.nrWersji).toBe(1);
    expect(meta!.typ).toBe('uprawy');
  });

  it('should parse dzialki filename', () => {
    const meta = parseGmlFilename(GML_FILENAME_DZIALKI);
    expect(meta).not.toBeNull();
    expect(meta!.typ).toBe('dzialkiReferencyjne');
  });

  it('should return null for invalid filename', () => {
    expect(parseGmlFilename('random-file.xml')).toBeNull();
    expect(parseGmlFilename('')).toBeNull();
  });
});

// ===========================================================================
// GML Type Detection
// ===========================================================================

describe('GML Type Detection', () => {
  it('should detect uprawy type', () => {
    expect(detectGmlType(GML_UPRAWY_SAMPLE)).toBe('uprawy');
  });

  it('should detect dzialki type', () => {
    expect(detectGmlType(GML_DZIALKI_SAMPLE)).toBe('dzialkiReferencyjne');
  });

  it('should return unknown for non-GML content', () => {
    expect(detectGmlType('<html><body>test</body></html>')).toBe('unknown');
  });
});

// ===========================================================================
// GML File Parsing
// ===========================================================================

describe('GML File Parsing', () => {
  it('should parse uprawy GML and extract crops', () => {
    const result = parseGmlFile(GML_UPRAWY_SAMPLE, GML_FILENAME_UPRAWY);

    expect(result.kodProducenta).toBe('068297014');
    expect(result.rokKampanii).toBe(2025);
    expect(result.uprawy.length).toBe(2);
    expect(result.dzialki.length).toBe(0);

    const crop1 = result.uprawy[0];
    expect(crop1.fid).toBe('66');
    expect(crop1.roslinaUprawna).toBe('ziemniak');
    expect(crop1.oznaczenie).toBe('N');
    expect(crop1.powierzchniaHa).toBe(1.0);
    expect(crop1.czyEkologiczna).toBe(false);
    expect(crop1.platnosci).toEqual(['ONW_2327', 'PWD_2327']);

    // Boundary should be valid WGS84 polygon
    expect(crop1.boundaryWgs84.type).toBe('Polygon');
    expect(crop1.centroid.latitude).toBeGreaterThan(0);
    expect(crop1.centroid.longitude).toBeGreaterThan(0);

    const crop2 = result.uprawy[1];
    expect(crop2.fid).toBe('67');
    expect(crop2.roslinaUprawna).toBe('pszenica ozima');
    expect(crop2.oznaczenie).toBe('AB');
  });

  it('should parse dzialki GML and extract parcels', () => {
    const result = parseGmlFile(GML_DZIALKI_SAMPLE, GML_FILENAME_DZIALKI);

    expect(result.kodProducenta).toBe('068297014');
    expect(result.dzialki.length).toBe(1);
    expect(result.uprawy.length).toBe(0);

    const parcel = result.dzialki[0];
    expect(parcel.fid).toBe('220106_5.0008.38');
    expect(parcel.terytGminy).toBe('220106');
    expect(parcel.obreb).toBe('5.0008');
    expect(parcel.nrDzialki).toBe('38');
    expect(parcel.powierzchniaHa).toBe(4.0);
    expect(parcel.boundaryWgs84.type).toBe('Polygon');
  });

  it('should throw for empty content', () => {
    expect(() => parseGmlFile('')).toThrow(GmlParseError);
  });

  it('should throw for content without producer code', () => {
    const noGospXml = `<?xml version="1.0"?>
    <FeatureCollection xmlns="http://www.opengis.net/gml">
      <featureMember>
        <something fid="1"><geometry></geometry></something>
      </featureMember>
    </FeatureCollection>`;

    expect(() => parseGmlFile(noGospXml)).toThrow(GmlParseError);
  });
});

// ===========================================================================
// ImportFieldsFromGml Handler
// ===========================================================================

describe('ImportFieldsFromGml', () => {
  let fieldRepo: InMemoryFieldRepository;
  let farmRepo: InMemoryFarmRepository;
  let cadastralParcelRepo: InMemoryCadastralParcelRepository;
  let cropRotationRepo: InMemoryCropRotationRepository;
  let boundaryRevisionRepo: InMemoryBoundaryRevisionRepository;
  let eventPublisher: SpyEventPublisher;
  let handler: ImportFieldsFromGmlHandler;

  beforeEach(() => {
    fieldRepo = new InMemoryFieldRepository();
    farmRepo = new InMemoryFarmRepository();
    cadastralParcelRepo = new InMemoryCadastralParcelRepository();
    cropRotationRepo = new InMemoryCropRotationRepository();
    boundaryRevisionRepo = new InMemoryBoundaryRevisionRepository();
    eventPublisher = new SpyEventPublisher();

    const guard = new FreemiumGuard(fieldRepo, {
      maxFields: 100,
      maxHa: 10000,
    });

    handler = new ImportFieldsFromGmlHandler(
      fieldRepo,
      farmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      guard,
    );

    // Seed a farm matching the producer code in test GML
    farmRepo.seed(
      makeFarm({
        producerCode: '068297014',
        name: 'Gospodarstwo Testowe',
      }),
    );
  });

  it('should import uprawy and create fields + crop rotations', async () => {
    const result = await handler.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      filename: GML_FILENAME_UPRAWY,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;

    expect(result.fieldsCreated).toBe(2);
    expect(result.fieldIds.length).toBe(2);
    expect(result.cropRotationsRecorded).toBe(2);
    expect(result.kodProducenta).toBe('068297014');
    expect(result.rokKampanii).toBe(2025);
    expect(result.warnings.length).toBe(0);

    // Verify fields created
    const allFields = fieldRepo.getAll();
    expect(allFields.length).toBe(2);

    const field1 = allFields.find((f) => f.name.includes('ziemniak'));
    expect(field1).toBeDefined();
    expect(field1!.areaHectares).toBe(1.0);

    // Verify boundary revisions
    const revisions = boundaryRevisionRepo.getAll();
    expect(revisions.length).toBe(2);

    // Verify crop rotations
    const crops = cropRotationRepo.getAll();
    expect(crops.length).toBe(2);
    expect(crops.map((c) => c.cropName).sort()).toEqual([
      'pszenica ozima',
      'ziemniak',
    ]);
  });

  it('should import dzialki and create cadastral parcels', async () => {
    const result = await handler.execute({
      gmlContent: GML_DZIALKI_SAMPLE,
      filename: GML_FILENAME_DZIALKI,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;

    expect(result.parcelsUpserted).toBe(1);
    expect(result.fieldsCreated).toBe(0);

    const parcels = cadastralParcelRepo.getAll();
    expect(parcels.length).toBe(1);
    expect(parcels[0].fullNumber).toBe('220106_5.0008.38');
    expect(parcels[0].terytGminy).toBe('220106');
  });

  it('should auto-resolve farm by producer code', async () => {
    const result = await handler.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
      // No targetFarmId – should auto-detect
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;
    expect(result.fieldsCreated).toBe(2);
  });

  it('should use explicit targetFarmId when provided', async () => {
    const specificFarm = makeFarm({
      id: createFarmId('specific-farm'),
      name: 'Specific Farm',
      producerCode: null,
    });
    farmRepo.seed(specificFarm);

    const result = await handler.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      filename: GML_FILENAME_UPRAWY,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
      targetFarmId: specificFarm.id,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;

    expect(result.fieldsCreated).toBe(2);
    expect(result.producerCodeAutoLinked).toBe(true);
    const fields = fieldRepo.getAll();
    expect(fields.every((f) => f.farmId === specificFarm.id)).toBe(true);
  });

  it('should auto-create farm when account has 0 farms', async () => {
    const emptyFarmRepo = new InMemoryFarmRepository();
    const guard = new FreemiumGuard(fieldRepo);
    const h = new ImportFieldsFromGmlHandler(
      fieldRepo,
      emptyFarmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      guard,
    );

    const result = await h.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      filename: GML_FILENAME_UPRAWY,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;
    expect(result.fieldsCreated).toBe(2);
    expect(result.farmAutoCreated).toBe(true);
    expect(result.farmName).toContain('068297014');
  });

  it('should auto-link producer code when account has 1 farm without code', async () => {
    const singleFarmRepo = new InMemoryFarmRepository();
    const farmWithoutCode = makeFarm({
      producerCode: null,
      name: 'Moja Farma',
    });
    singleFarmRepo.seed(farmWithoutCode);

    const guard = new FreemiumGuard(fieldRepo);
    const h = new ImportFieldsFromGmlHandler(
      fieldRepo,
      singleFarmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      guard,
    );

    const result = await h.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      filename: GML_FILENAME_UPRAWY,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;
    expect(result.fieldsCreated).toBe(2);
    expect(result.producerCodeAutoLinked).toBe(true);
    expect(result.farmName).toBe('Moja Farma');
  });

  it('should return farm_selection_required when account has multiple farms without match', async () => {
    const multiFarmRepo = new InMemoryFarmRepository();
    multiFarmRepo.seed(makeFarm({ id: createFarmId('farm-a'), name: 'Farma A', producerCode: '111111111' }));
    multiFarmRepo.seed(makeFarm({ id: createFarmId('farm-b'), name: 'Farma B', producerCode: '222222222' }));

    const guard = new FreemiumGuard(fieldRepo);
    const h = new ImportFieldsFromGmlHandler(
      fieldRepo,
      multiFarmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      guard,
    );

    const result = await h.execute({
      gmlContent: GML_UPRAWY_SAMPLE,
      filename: GML_FILENAME_UPRAWY,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('farm_selection_required');
    if (result.status !== 'farm_selection_required') return;
    expect(result.farms).toHaveLength(2);
    expect(result.kodProducenta).toBe('068297014');
    expect(result.farms.map((f) => f.name).sort()).toEqual(['Farma A', 'Farma B']);
  });

  it('should enforce freemium limits', async () => {
    // Guard with very low limits
    const strictGuard = new FreemiumGuard(fieldRepo, {
      maxFields: 1,
      maxHa: 0.5,
    });

    const h = new ImportFieldsFromGmlHandler(
      fieldRepo,
      farmRepo,
      cadastralParcelRepo,
      cropRotationRepo,
      boundaryRevisionRepo,
      eventPublisher,
      strictGuard,
    );

    // GML has 2 uprawy → should exceed maxFields=1
    await expect(
      h.execute({
        gmlContent: GML_UPRAWY_SAMPLE,
        filename: GML_FILENAME_UPRAWY,
        accountId: TEST_ACCOUNT_ID,
        userId: TEST_USER_ID,
      }),
    ).rejects.toThrow();
  });

  it('should upsert existing cadastral parcels', async () => {
    // First import
    await handler.execute({
      gmlContent: GML_DZIALKI_SAMPLE,
      filename: GML_FILENAME_DZIALKI,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    // Second import – same parcel, should update not duplicate
    const result = await handler.execute({
      gmlContent: GML_DZIALKI_SAMPLE,
      filename: GML_FILENAME_DZIALKI,
      accountId: TEST_ACCOUNT_ID,
      userId: TEST_USER_ID,
    });

    expect(result.status).toBe('imported');
    if (result.status !== 'imported') return;
    expect(result.parcelsUpserted).toBe(1);
    const parcels = cadastralParcelRepo.getAll();
    expect(parcels.length).toBe(1); // Still 1, not 2
  });
});
