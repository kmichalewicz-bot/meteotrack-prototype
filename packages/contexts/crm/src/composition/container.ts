/**
 * DI Container Setup for CRM Context
 *
 * This is the composition root for the CRM context.
 * All dependencies are registered here.
 *
 * NOTE: CRM is staff-only, no accountId scoping needed (unlike farm-management).
 */

import 'reflect-metadata';
import { container } from 'tsyringe';
import type { Firestore } from 'firebase-admin/firestore';

import { TOKENS } from './tokens';

// Repositories
import { FirestoreContactRepository } from '../infrastructure/persistence/FirestoreContactRepository';
import { FirestoreCompanyRepository } from '../infrastructure/persistence/FirestoreCompanyRepository';
import { FirestoreDealRepository } from '../infrastructure/persistence/FirestoreDealRepository';
import { FirestoreQuoteRepository } from '../infrastructure/persistence/FirestoreQuoteRepository';
import { FirestoreActivityRepository } from '../infrastructure/persistence/FirestoreActivityRepository';
import { FirestorePipelineRepository } from '../infrastructure/persistence/FirestorePipelineRepository';
import { FirestoreCrmProductRepository } from '../infrastructure/persistence/FirestoreCrmProductRepository';
import { FirestoreLeadRepository } from '../infrastructure/persistence/FirestoreLeadRepository';
import { FirestoreQuoteViewRepository } from '../infrastructure/persistence/FirestoreQuoteViewRepository';

// Import infrastructure
import { ImportIdMapRepository } from '../infrastructure/import/ImportIdMapRepository';
import { ImportLogRepository } from '../infrastructure/import/ImportLogRepository';

// Messaging
import { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Creates a scoped container for CRM context.
 *
 * This is called per-request to provide request-scoped dependencies.
 *
 * @param db - Firestore database instance
 * @returns Child container with registered dependencies
 */
export function createRequestContainer(db: Firestore) {
  // Create a child container for this request
  const requestContainer = container.createChildContainer();

  // Register infrastructure primitives
  requestContainer.registerInstance(TOKENS.Database, db);

  // Register repositories
  requestContainer.register(TOKENS.ContactRepository, {
    useFactory: (c) => new FirestoreContactRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.CompanyRepository, {
    useFactory: (c) => new FirestoreCompanyRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.DealRepository, {
    useFactory: (c) => new FirestoreDealRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.QuoteRepository, {
    useFactory: (c) => new FirestoreQuoteRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.ActivityRepository, {
    useFactory: (c) => new FirestoreActivityRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.PipelineRepository, {
    useFactory: (c) => new FirestorePipelineRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.ProductRepository, {
    useFactory: (c) => new FirestoreCrmProductRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.LeadRepository, {
    useFactory: (c) => new FirestoreLeadRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.QuoteViewRepository, {
    useFactory: (c) => new FirestoreQuoteViewRepository(c.resolve(TOKENS.Database)),
  });

  // Import infrastructure
  requestContainer.register(TOKENS.ImportIdMapRepository, {
    useFactory: (c) => new ImportIdMapRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.ImportLogRepository, {
    useFactory: (c) => new ImportLogRepository(c.resolve(TOKENS.Database)),
  });

  // Messaging
  requestContainer.register(TOKENS.EventPublisher, {
    useFactory: (c) => new FirestoreEventPublisher(c.resolve(TOKENS.Database)),
  });

  return requestContainer;
}
