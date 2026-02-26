import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { db, FieldData, TRIGGER_CONFIG } from './shared';

export const onFieldUpdated = onDocumentUpdated(TRIGGER_CONFIG, async (event) => {
  const beforeData = event.data?.before.data() as FieldData | undefined;
  const afterData = event.data?.after.data() as FieldData | undefined;

  if (!beforeData || !afterData) {
    logger.warn('Field data is undefined', { fieldId: event.params.fieldId });
    return;
  }

  const fieldId = event.params.fieldId;
  const accountId = event.params.accountId;

  const areaChanged = beforeData.areaHectares !== afterData.areaHectares;
  const farmChanged = beforeData.farmId !== afterData.farmId;
  const statusChanged = beforeData.status !== afterData.status;

  if (!areaChanged && !farmChanged && !statusChanged) {
    logger.debug('No counter-relevant changes', { fieldId });
    return;
  }

  logger.info('Field updated, syncing farm counters', {
    fieldId,
    areaChanged,
    farmChanged,
    statusChanged,
    beforeArea: beforeData.areaHectares,
    afterArea: afterData.areaHectares,
    beforeFarm: beforeData.farmId,
    afterFarm: afterData.farmId,
  });

  try {
    const batch = db.batch();

    if (areaChanged && !farmChanged) {
      const areaDiff = afterData.areaHectares - beforeData.areaHectares;
      const farmRef = db.doc(`accounts/${accountId}/farms/${afterData.farmId}`);

      batch.update(farmRef, {
        totalAreaHectares: FieldValue.increment(areaDiff),
        updatedAt: FieldValue.serverTimestamp(),
      });

      logger.info('Area changed', { farmId: afterData.farmId, areaDiff });
    }

    if (farmChanged) {
      const oldFarmRef = db.doc(`accounts/${accountId}/farms/${beforeData.farmId}`);
      batch.update(oldFarmRef, {
        fieldCount: FieldValue.increment(-1),
        totalAreaHectares: FieldValue.increment(-beforeData.areaHectares),
        updatedAt: FieldValue.serverTimestamp(),
      });

      const newFarmRef = db.doc(`accounts/${accountId}/farms/${afterData.farmId}`);
      batch.update(newFarmRef, {
        fieldCount: FieldValue.increment(1),
        totalAreaHectares: FieldValue.increment(afterData.areaHectares),
        updatedAt: FieldValue.serverTimestamp(),
      });

      logger.info('Farm reassignment', {
        oldFarmId: beforeData.farmId,
        newFarmId: afterData.farmId,
        areaHectares: afterData.areaHectares,
      });
    }

    await batch.commit();
    logger.info('Farm counters synced', { fieldId });
  } catch (error) {
    logger.error('Failed to sync farm counters', {
      fieldId,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
});
