/**
 * Firestore Triggers
 *
 * Re-exports Firestore document triggers from bounded contexts.
 * These are automatically discovered by Firebase CLI during deployment.
 */

// Farm Management Context Triggers
export {
  onFieldCreated,
  onFieldUpdated,
  onFieldDeleted,
  onFarmDeleted,
} from '@meteotrack/ctx-farm-management';
