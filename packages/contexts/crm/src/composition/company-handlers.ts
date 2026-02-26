/**
 * Company Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateCompanyHandler } from '../application/commands/CreateCompanyHandler';
import { UpdateCompanyHandler } from '../application/commands/UpdateCompanyHandler';
import { DeleteCompanyHandler } from '../application/commands/DeleteCompanyHandler';

// Query Handlers
import { ListCompaniesHandler } from '../application/queries/ListCompaniesHandler';
import { GetCompanyHandler } from '../application/queries/GetCompanyHandler';

import type { CompanyRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Company Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class CompanyHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createCompanyHandler(): CreateCompanyHandler {
    return new CreateCompanyHandler(
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateCompanyHandler(): UpdateCompanyHandler {
    return new UpdateCompanyHandler(
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  deleteCompanyHandler(): DeleteCompanyHandler {
    return new DeleteCompanyHandler(
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listCompaniesHandler(): ListCompaniesHandler {
    return new ListCompaniesHandler(
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
    );
  }

  getCompanyHandler(): GetCompanyHandler {
    return new GetCompanyHandler(
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
    );
  }
}
