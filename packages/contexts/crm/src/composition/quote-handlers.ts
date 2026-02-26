/**
 * Quote Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateQuoteHandler } from '../application/commands/CreateQuoteHandler';
import { UpdateQuoteHandler } from '../application/commands/UpdateQuoteHandler';
import { SendQuoteHandler } from '../application/commands/SendQuoteHandler';
import { DuplicateQuoteHandler } from '../application/commands/DuplicateQuoteHandler';
import { ReassignQuoteHandler } from '../application/commands/ReassignQuoteHandler';

// Query Handlers
import { ListQuotesHandler } from '../application/queries/ListQuotesHandler';
import { GetQuoteHandler } from '../application/queries/GetQuoteHandler';
import { GetQuoteByTokenHandler } from '../application/queries/GetQuoteByTokenHandler';
import { ListQuoteViewsHandler } from '../application/queries/ListQuoteViewsHandler';

import type { QuoteRepository, QuoteViewRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Quote Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class QuoteHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createQuoteHandler(): CreateQuoteHandler {
    return new CreateQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateQuoteHandler(): UpdateQuoteHandler {
    return new UpdateQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  sendQuoteHandler(): SendQuoteHandler {
    return new SendQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  duplicateQuoteHandler(): DuplicateQuoteHandler {
    return new DuplicateQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  reassignQuoteHandler(): ReassignQuoteHandler {
    return new ReassignQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listQuotesHandler(): ListQuotesHandler {
    return new ListQuotesHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
    );
  }

  getQuoteHandler(): GetQuoteHandler {
    return new GetQuoteHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
    );
  }

  getQuoteByTokenHandler(): GetQuoteByTokenHandler {
    return new GetQuoteByTokenHandler(
      this.container.resolve<QuoteRepository>(TOKENS.QuoteRepository),
      this.container.resolve<QuoteViewRepository>(TOKENS.QuoteViewRepository),
    );
  }

  listQuoteViewsHandler(): ListQuoteViewsHandler {
    return new ListQuoteViewsHandler(
      this.container.resolve<QuoteViewRepository>(TOKENS.QuoteViewRepository),
    );
  }
}
