/**
 * Firestore collection path helpers for farm-management context.
 *
 * Layout:
 *   accounts/{accountId}/farms/{farmId}
 *   accounts/{accountId}/fields/{fieldId}
 *     /boundary_revisions/{revId}
 *     /crop_rotations/{entryId}
 *     /management_zones/{zoneId}
 *   accounts/{accountId}/field_assignments/{assignmentId}
 *   accounts/{accountId}/cadastral_parcels/{parcelId}
 *   accounts/{accountId}/farms/{farmId}/season_plans/{planId}
 *   config/crop_catalog/crop_types/{cropTypeId}
 *   config/crop_catalog/versions/{versionId}
 *
 * Fields live at account level (not nested under farms) because
 * a field can be reassigned between farms across seasons.
 */

import type { Firestore } from 'firebase-admin/firestore';
import type { AccountId, FarmId, FieldId, PlanId } from '@meteotrack/shared-kernel';

export function farmsCol(db: Firestore, accountId: AccountId) {
  return db.collection(`accounts/${accountId as string}/farms`);
}

export function farmDoc(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return farmsCol(db, accountId).doc(farmId as string);
}

export function fieldsCol(db: Firestore, accountId: AccountId) {
  return db.collection(`accounts/${accountId as string}/fields`);
}

export function fieldDoc(db: Firestore, accountId: AccountId, fieldId: FieldId) {
  return fieldsCol(db, accountId).doc(fieldId as string);
}

export function boundaryRevisionsCol(db: Firestore, accountId: AccountId, fieldId: FieldId) {
  return fieldDoc(db, accountId, fieldId).collection('boundary_revisions');
}

export function cropRotationsCol(db: Firestore, accountId: AccountId, fieldId: FieldId) {
  return fieldDoc(db, accountId, fieldId).collection('crop_rotations');
}

export function managementZonesCol(db: Firestore, accountId: AccountId, fieldId: FieldId) {
  return fieldDoc(db, accountId, fieldId).collection('management_zones');
}

export function fieldAssignmentsCol(db: Firestore, accountId: AccountId) {
  return db.collection(`accounts/${accountId as string}/field_assignments`);
}

export function cadastralParcelsCol(db: Firestore, accountId: AccountId) {
  return db.collection(`accounts/${accountId as string}/cadastral_parcels`);
}

export function seasonPlansCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/season_plans`);
}

export function seasonPlanDoc(db: Firestore, accountId: AccountId, farmId: FarmId, planId: PlanId) {
  return seasonPlansCol(db, accountId, farmId).doc(planId as string);
}

export function cropCatalogCropTypesCol(db: Firestore) {
  return db.collection('config/crop_catalog/crop_types');
}

export function cropCatalogCropTypeDoc(db: Firestore, cropTypeId: string) {
  return cropCatalogCropTypesCol(db).doc(cropTypeId);
}

export function cropCatalogVersionsCol(db: Firestore) {
  return db.collection('config/crop_catalog/versions');
}

export function cropCatalogVersionDoc(db: Firestore, versionId: string) {
  return cropCatalogVersionsCol(db).doc(versionId);
}

export function domainEventsCol(db: Firestore) {
  return db.collection('domain_events');
}

// ---------------------------------------------------------------------------
// Inventory (sub-collections under farm)
// ---------------------------------------------------------------------------

export function inventoryCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/inventory`);
}

export function inventoryDoc(db: Firestore, accountId: AccountId, farmId: FarmId, itemId: string) {
  return inventoryCol(db, accountId, farmId).doc(itemId);
}

export function stockMovementsCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/stock_movements`);
}

export function stockMovementDoc(db: Firestore, accountId: AccountId, farmId: FarmId, movementId: string) {
  return stockMovementsCol(db, accountId, farmId).doc(movementId);
}

export function storageLocationsCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/storage_locations`);
}

export function storageLocationDoc(db: Firestore, accountId: AccountId, farmId: FarmId, locationId: string) {
  return storageLocationsCol(db, accountId, farmId).doc(locationId);
}

export function refuelingsCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/refuelings`);
}

export function refuelingDoc(db: Firestore, accountId: AccountId, farmId: FarmId, refuelingId: string) {
  return refuelingsCol(db, accountId, farmId).doc(refuelingId);
}

// ---------------------------------------------------------------------------
// Treatments (sub-collections under farm)
// ---------------------------------------------------------------------------

export function treatmentsCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/treatments`);
}

export function treatmentDoc(db: Firestore, accountId: AccountId, farmId: FarmId, treatmentId: string) {
  return treatmentsCol(db, accountId, farmId).doc(treatmentId);
}

export function treatmentTemplatesCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/treatment_templates`);
}

export function treatmentTemplateDoc(db: Firestore, accountId: AccountId, farmId: FarmId, templateId: string) {
  return treatmentTemplatesCol(db, accountId, farmId).doc(templateId);
}

// Treatment types: system-wide + farm-specific
export function treatmentTypesCol(db: Firestore) {
  return db.collection('config/treatment_types/types');
}

export function treatmentTypeDoc(db: Firestore, typeId: string) {
  return treatmentTypesCol(db).doc(typeId);
}

export function farmTreatmentTypesCol(db: Firestore, accountId: AccountId, farmId: FarmId) {
  return db.collection(`accounts/${accountId as string}/farms/${farmId as string}/treatment_types`);
}

export function farmTreatmentTypeDoc(db: Firestore, accountId: AccountId, farmId: FarmId, typeId: string) {
  return farmTreatmentTypesCol(db, accountId, farmId).doc(typeId);
}
