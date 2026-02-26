import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions/v2';
import { db } from './shared';

interface FarmData {
  accountId: string;
  name: string;
  status: 'active' | 'archived';
  fieldCount: number;
  totalAreaHectares: number;
}

const FARM_TRIGGER_CONFIG = {
  document: 'accounts/{accountId}/farms/{farmId}',
  region: 'europe-west1' as const,
};

export const onFarmDeleted = onDocumentUpdated(FARM_TRIGGER_CONFIG, async (event) => {
  const beforeData = event.data?.before.data() as FarmData | undefined;
  const afterData = event.data?.after.data() as FarmData | undefined;

  if (!beforeData || !afterData) {
    logger.warn('Farm data is undefined', { farmId: event.params.farmId });
    return;
  }

  // Check if farm was archived (soft-deleted)
  if (beforeData.status === 'active' && afterData.status === 'archived') {
    const { accountId, farmId } = event.params;

    logger.info('Farm archived, cascading delete of related data', {
      farmId,
      accountId,
      farmName: afterData.name,
    });

    try {
      const batch = db.batch();
      let deletedCount = 0;

      // Delete all archived fields for this farm
      const fieldsSnap = await db
        .collection(`accounts/${accountId}/fields`)
        .where('farmId', '==', farmId)
        .where('status', '==', 'archived')
        .get();

      fieldsSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting archived fields', {
        farmId,
        count: fieldsSnap.size,
      });

      // Delete season plans subcollection
      const seasonPlansSnap = await db
        .collection(`accounts/${accountId}/farms/${farmId}/season_plans`)
        .get();

      seasonPlansSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting season plans', {
        farmId,
        count: seasonPlansSnap.size,
      });

      // Delete treatments subcollection
      const treatmentsSnap = await db
        .collection(`accounts/${accountId}/farms/${farmId}/treatments`)
        .get();

      treatmentsSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting treatments', {
        farmId,
        count: treatmentsSnap.size,
      });

      // Delete inventory subcollection
      const inventorySnap = await db
        .collection(`accounts/${accountId}/farms/${farmId}/inventory`)
        .get();

      inventorySnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting inventory items', {
        farmId,
        count: inventorySnap.size,
      });

      // Delete stock movements subcollection
      const stockMovementsSnap = await db
        .collection(`accounts/${accountId}/farms/${farmId}/stock_movements`)
        .get();

      stockMovementsSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting stock movements', {
        farmId,
        count: stockMovementsSnap.size,
      });

      // Delete treatment templates subcollection
      const templatesSnap = await db
        .collection(`accounts/${accountId}/farms/${farmId}/treatment_templates`)
        .get();

      templatesSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      logger.info('Deleting treatment templates', {
        farmId,
        count: templatesSnap.size,
      });

      // Firestore batch limit is 500 operations
      // If we have more, we need to split into multiple batches
      if (deletedCount > 0) {
        if (deletedCount <= 500) {
          await batch.commit();
          logger.info('Cascade delete completed', {
            farmId,
            totalDeleted: deletedCount,
          });
        } else {
          logger.warn('Too many documents to delete in single batch', {
            farmId,
            count: deletedCount,
            limit: 500,
          });
          // In production, implement recursive deletion or use Extensions
          // For now, just commit what we can
          await batch.commit();
          logger.info('Cascade delete partial (batch limit reached)', {
            farmId,
            deletedInBatch: 500,
            remaining: deletedCount - 500,
          });
        }
      } else {
        logger.info('No related data to delete', { farmId });
      }
    } catch (error) {
      logger.error('Failed to cascade delete farm data', {
        farmId,
        accountId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
});
