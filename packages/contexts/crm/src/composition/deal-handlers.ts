/**
 * Deal Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateDealHandler } from '../application/commands/CreateDealHandler';
import { UpdateDealHandler } from '../application/commands/UpdateDealHandler';
import { MoveDealStageHandler } from '../application/commands/MoveDealStageHandler';

// Query Handlers
import { ListDealsHandler } from '../application/queries/ListDealsHandler';
import { GetDealHandler } from '../application/queries/GetDealHandler';
import { ListDealsByStageHandler } from '../application/queries/ListDealsByStageHandler';

import type { DealRepository, PipelineRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Deal Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class DealHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createDealHandler(): CreateDealHandler {
    return new CreateDealHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateDealHandler(): UpdateDealHandler {
    return new UpdateDealHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  moveDealStageHandler(): MoveDealStageHandler {
    return new MoveDealStageHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listDealsHandler(): ListDealsHandler {
    return new ListDealsHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
    );
  }

  getDealHandler(): GetDealHandler {
    return new GetDealHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
    );
  }

  listDealsByStageHandler(): ListDealsByStageHandler {
    return new ListDealsByStageHandler(
      this.container.resolve<DealRepository>(TOKENS.DealRepository),
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
    );
  }
}
