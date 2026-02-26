import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { db, FieldData, TRIGGER_CONFIG } from './shared';

export const onFieldCreated = onDocumentCreated(TRIGGER_CONFIG, async (event) => {
  const fieldData = event.data?.data() as FieldData | undefined;
  if (!fieldData) {
    logger.warn('Field data is undefined', { fieldId: event.params.fieldId });
    return;
  }

  const { farmId, accountId, areaHectares, name } = fieldData;
  const fieldId = event.params.fieldId;

  logger.info('Field created, updating farm counters', {
    fieldId,
    farmId,
    accountId,
    areaHectares,
    fieldName: name,
  });

  try {
    const farmRef = db.doc(`accounts/${accountId}/farms/${farmId}`);

    await farmRef.update({
      fieldCount: FieldValue.increment(1),
      totalAreaHectares: FieldValue.increment(areaHectares),
      updatedAt: FieldValue.serverTimestamp(),
    });

    logger.info('Farm counters incremented', { farmId, incrementedBy: areaHectares });
  } catch (error) {
    logger.error('Failed to increment farm counters', {
      farmId,
      fieldId,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
});
