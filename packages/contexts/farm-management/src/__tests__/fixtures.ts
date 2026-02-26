/**
 * Reusable test fixtures and factory functions.
 */

import {
  createFieldId,
  createFarmId,
  createAccountId,
  createTimestamp,
  createTreatmentId,
  createTreatmentTypeId,
  createTreatmentTemplateId,
  createInventoryItemId,
} from '@meteotrack/shared-kernel';
import type {
  FieldId,
  FarmId,
  AccountId,
  TreatmentId,
  TreatmentTypeId,
  TreatmentTemplateId,
  GeoPolygon,
  GeoPoint,
} from '@meteotrack/shared-kernel';
import { Field } from '../domain/entities/Field';
import { Farm } from '../domain/entities/Farm';
import { Treatment } from '../domain/entities/Treatment';
import type { TreatmentCategory, TreatmentProduct } from '../domain/entities/Treatment';
import { TreatmentType } from '../domain/entities/TreatmentType';
import { TreatmentTemplate } from '../domain/entities/TreatmentTemplate';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const TEST_ACCOUNT_ID = createAccountId('test-account-001');
export const TEST_FARM_ID = createFarmId('test-farm-001');
export const TEST_FIELD_ID = createFieldId('test-field-001');
export const TEST_USER_ID = 'test-user-001';
export const TEST_TREATMENT_ID = createTreatmentId('test-treatment-001');
export const TEST_TREATMENT_TYPE_ID = createTreatmentTypeId('test-type-001');
export const TEST_TREATMENT_TEMPLATE_ID = createTreatmentTemplateId('test-template-001');
export const TEST_INVENTORY_ITEM_ID = createInventoryItemId('test-inv-001');

// A simple square polygon in Poland (near Gdansk area, WGS84)
export const TEST_POLYGON: GeoPolygon = {
  type: 'Polygon',
  coordinates: [
    [
      [18.5, 54.3],
      [18.6, 54.3],
      [18.6, 54.4],
      [18.5, 54.4],
      [18.5, 54.3],
    ],
  ],
} as unknown as GeoPolygon;

export const TEST_CENTROID: GeoPoint = {
  latitude: 54.35,
  longitude: 18.55,
};

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

export function makeFarm(overrides?: {
  id?: FarmId;
  accountId?: AccountId;
  name?: string;
  producerCode?: string | null;
}): Farm {
  return Farm.create({
    id: overrides?.id ?? TEST_FARM_ID,
    accountId: overrides?.accountId ?? TEST_ACCOUNT_ID,
    name: overrides?.name ?? 'Gospodarstwo Testowe',
    producerCode: overrides && 'producerCode' in overrides
      ? overrides.producerCode
      : '068297014',
  });
}

export function makeField(overrides?: {
  id?: FieldId;
  farmId?: FarmId;
  accountId?: AccountId;
  name?: string;
  areaHectares?: number;
  boundary?: GeoPolygon | null;
  centroid?: GeoPoint | null;
}): Field {
  return Field.create({
    id: overrides?.id ?? TEST_FIELD_ID,
    farmId: overrides?.farmId ?? TEST_FARM_ID,
    accountId: overrides?.accountId ?? TEST_ACCOUNT_ID,
    name: overrides?.name ?? 'Pole Zachodnie',
    displayColor: '#4CAF50',
    boundary: overrides?.boundary ?? TEST_POLYGON,
    boundarySource: 'manual_draw',
    areaHectares: overrides?.areaHectares ?? 12.5,
    centroid: overrides?.centroid ?? TEST_CENTROID,
    createdBy: TEST_USER_ID,
  });
}

// ---------------------------------------------------------------------------
// GML fixtures
// ---------------------------------------------------------------------------

export const GML_UPRAWY_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<FeatureCollection xmlns="http://www.opengis.net/gml"
  xmlns:gml="http://www.opengis.net/gml">
  <featureMember>
    <uprawa fid="66">
      <geometry>
        <Polygon srsName="EPSG:2180">
          <exterior>
            <LinearRing>
              <posList srsDimension="2">500000 200000 500100 200000 500100 200100 500000 200100 500000 200000</posList>
            </LinearRing>
          </exterior>
        </Polygon>
      </geometry>
      <gospodarstwo>068297014-PLA-25-0001</gospodarstwo>
      <oznaczenie_uprawy>N</oznaczenie_uprawy>
      <powierzchnia>1.0</powierzchnia>
      <roslina_uprawna>ziemniak</roslina_uprawna>
      <czy_ekologiczna>false</czy_ekologiczna>
      <czy_niezgloszona>false</czy_niezgloszona>
      <lista_platnosci>ONW_2327, PWD_2327</lista_platnosci>
    </uprawa>
  </featureMember>
  <featureMember>
    <uprawa fid="67">
      <geometry>
        <Polygon srsName="EPSG:2180">
          <exterior>
            <LinearRing>
              <posList srsDimension="2">500200 200000 500300 200000 500300 200100 500200 200100 500200 200000</posList>
            </LinearRing>
          </exterior>
        </Polygon>
      </geometry>
      <gospodarstwo>068297014-PLA-25-0001</gospodarstwo>
      <oznaczenie_uprawy>AB</oznaczenie_uprawy>
      <powierzchnia>1.0</powierzchnia>
      <roslina_uprawna>pszenica ozima</roslina_uprawna>
      <czy_ekologiczna>false</czy_ekologiczna>
      <czy_niezgloszona>false</czy_niezgloszona>
    </uprawa>
  </featureMember>
</FeatureCollection>`;

export const GML_DZIALKI_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<FeatureCollection xmlns="http://www.opengis.net/gml"
  xmlns:gml="http://www.opengis.net/gml">
  <featureMember>
    <dzialkaReferencyjna fid="220106_5.0008.38">
      <geometry>
        <Polygon srsName="EPSG:2180">
          <exterior>
            <LinearRing>
              <posList srsDimension="2">500000 200000 500200 200000 500200 200200 500000 200200 500000 200000</posList>
            </LinearRing>
          </exterior>
        </Polygon>
      </geometry>
      <gospodarstwo>068297014-PLA-25-0001</gospodarstwo>
      <powierzchnia>4.0</powierzchnia>
    </dzialkaReferencyjna>
  </featureMember>
</FeatureCollection>`;

export const GML_FILENAME_UPRAWY =
  '068297014-PLA-25-0001_uprawy_2025-08-08godz08-17-02.gml';

export const GML_FILENAME_DZIALKI =
  '068297014-PLA-25-0001_dzialkiReferencyjne_2025-08-08godz08-17-02.gml';

// ---------------------------------------------------------------------------
// Treatment fixtures
// ---------------------------------------------------------------------------

export function makeTreatmentType(overrides?: {
  id?: TreatmentTypeId;
  farmId?: FarmId | null;
  name?: string;
  category?: TreatmentCategory;
  requiresProduct?: boolean;
  requiresDosage?: boolean;
  requiresSorCompliance?: boolean;
  isCustom?: boolean;
}): TreatmentType {
  return TreatmentType.create({
    id: overrides?.id ?? TEST_TREATMENT_TYPE_ID,
    farmId: overrides?.farmId !== undefined ? overrides.farmId : null,
    name: overrides?.name ?? 'Oprysk fungicydowy',
    category: overrides?.category ?? 'CROP_PROTECTION',
    icon: 'shield',
    color: '#FF9800',
    requiresProduct: overrides?.requiresProduct ?? true,
    requiresDosage: overrides?.requiresDosage ?? true,
    requiresSorCompliance: overrides?.requiresSorCompliance ?? true,
    isCustom: overrides?.isCustom ?? false,
  });
}

export function makeTreatment(overrides?: {
  id?: TreatmentId;
  farmId?: FarmId;
  accountId?: AccountId;
  seasonYear?: number;
  treatmentTypeId?: TreatmentTypeId;
  treatmentTypeName?: string;
  category?: TreatmentCategory;
  fieldIds?: FieldId[];
  fieldNames?: string[];
  treatedAreaHa?: number;
  createdBy?: string;
  cropName?: string | null;
  plannedDate?: string | null;
  products?: TreatmentProduct[];
}): Treatment {
  const treatment = Treatment.create({
    id: overrides?.id ?? TEST_TREATMENT_ID,
    farmId: overrides?.farmId ?? TEST_FARM_ID,
    accountId: overrides?.accountId ?? TEST_ACCOUNT_ID,
    seasonYear: overrides?.seasonYear ?? 2026,
    treatmentTypeId: overrides?.treatmentTypeId ?? TEST_TREATMENT_TYPE_ID,
    treatmentTypeName: overrides?.treatmentTypeName ?? 'Oprysk fungicydowy',
    category: overrides?.category ?? 'CROP_PROTECTION',
    fieldIds: overrides?.fieldIds ?? [TEST_FIELD_ID],
    fieldNames: overrides?.fieldNames ?? ['Pole Zachodnie'],
    treatedAreaHa: overrides?.treatedAreaHa ?? 12.5,
    createdBy: overrides?.createdBy ?? TEST_USER_ID,
    cropName: overrides?.cropName ?? 'Pszenica ozima',
    plannedDate: overrides?.plannedDate,
  });

  // Add products if specified
  if (overrides?.products) {
    for (const product of overrides.products) {
      treatment.addProduct(product);
    }
  }

  // Clear domain events from creation so tests start clean
  treatment.clearDomainEvents();

  return treatment;
}

export function makeTreatmentProduct(overrides?: Partial<TreatmentProduct>): TreatmentProduct {
  return {
    inventoryItemId: overrides?.inventoryItemId ?? TEST_INVENTORY_ITEM_ID,
    productName: overrides?.productName ?? 'Amistar 250 SC',
    category: overrides?.category ?? 'PPP',
    registrationNumber: overrides?.registrationNumber ?? 'R-231/2019',
    dosagePerHa: overrides?.dosagePerHa ?? 1.0,
    dosageUnit: overrides?.dosageUnit ?? 'l',
    totalQuantity: overrides?.totalQuantity ?? 12.5,
    unitCost: overrides?.unitCost ?? 168,
    totalCost: overrides?.totalCost ?? 2100,
  };
}

export function makeTreatmentTemplate(overrides?: {
  id?: TreatmentTemplateId;
  farmId?: FarmId;
  name?: string;
  treatmentTypeId?: TreatmentTypeId;
  category?: TreatmentCategory;
}): TreatmentTemplate {
  return TreatmentTemplate.create({
    id: overrides?.id ?? TEST_TREATMENT_TEMPLATE_ID,
    farmId: overrides?.farmId ?? TEST_FARM_ID,
    name: overrides?.name ?? 'Oprysk T1 ozimych',
    treatmentTypeId: overrides?.treatmentTypeId ?? TEST_TREATMENT_TYPE_ID,
    category: overrides?.category ?? 'CROP_PROTECTION',
  });
}
