/**
 * DI Container Setup
 *
 * This is the composition root for the farm-management context.
 * All dependencies are registered here.
 */

import 'reflect-metadata';
import { container } from 'tsyringe';
import type { Firestore } from 'firebase-admin/firestore';
import type { AccountId } from '@meteotrack/shared-kernel';

import { TOKENS } from './tokens';

// Repositories
import { FirestoreFieldRepository } from '../infrastructure/persistence/FirestoreFieldRepository';
import { FirestoreFarmRepository } from '../infrastructure/persistence/FirestoreFarmRepository';
import { FirestoreBoundaryRevisionRepository } from '../infrastructure/persistence/FirestoreBoundaryRevisionRepository';
import { FirestoreCropRotationRepository } from '../infrastructure/persistence/FirestoreCropRotationRepository';
import { FirestoreCadastralParcelRepository } from '../infrastructure/persistence/FirestoreCadastralParcelRepository';

// Messaging
import { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

// Application
import { FreemiumGuard } from '../application/FreemiumGuard';

/**
 * Creates a scoped container for a specific account and database instance.
 *
 * This is called per-request to provide request-scoped dependencies.
 *
 * @param db - Firestore database instance
 * @param accountId - Account ID for multi-tenancy
 * @returns Child container with registered dependencies
 */
export function createRequestContainer(db: Firestore, accountId: AccountId) {
  // Create a child container for this request
  const requestContainer = container.createChildContainer();

  // Register infrastructure primitives
  requestContainer.registerInstance(TOKENS.Database, db);
  requestContainer.registerInstance(TOKENS.AccountId, accountId);

  // Register repositories
  requestContainer.register(TOKENS.FieldRepository, {
    useFactory: (c) => new FirestoreFieldRepository(
      c.resolve(TOKENS.Database),
      c.resolve(TOKENS.AccountId),
    ),
  });

  requestContainer.register(TOKENS.FarmRepository, {
    useFactory: (c) => new FirestoreFarmRepository(
      c.resolve(TOKENS.Database),
      c.resolve(TOKENS.AccountId),
    ),
  });

  requestContainer.register(TOKENS.BoundaryRevisionRepository, {
    useFactory: (c) => new FirestoreBoundaryRevisionRepository(
      c.resolve(TOKENS.Database),
      c.resolve(TOKENS.AccountId),
    ),
  });

  requestContainer.register(TOKENS.CropRotationRepository, {
    useFactory: (c) => new FirestoreCropRotationRepository(
      c.resolve(TOKENS.Database),
      c.resolve(TOKENS.AccountId),
    ),
  });

  requestContainer.register(TOKENS.CadastralParcelRepository, {
    useFactory: (c) => new FirestoreCadastralParcelRepository(
      c.resolve(TOKENS.Database),
      c.resolve(TOKENS.AccountId),
    ),
  });

  // Register messaging
  requestContainer.register(TOKENS.EventPublisher, {
    useFactory: (c) => new FirestoreEventPublisher(c.resolve(TOKENS.Database)),
  });

  // Register application services
  requestContainer.register(TOKENS.FreemiumGuard, {
    useFactory: (c) => new FreemiumGuard(c.resolve(TOKENS.FieldRepository)),
  });

  return requestContainer;
}
