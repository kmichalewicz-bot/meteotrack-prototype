/**
 * Lead Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateLeadHandler } from '../application/commands/CreateLeadHandler';
import { UpdateLeadHandler } from '../application/commands/UpdateLeadHandler';
import { QualifyLeadHandler } from '../application/commands/QualifyLeadHandler';
import { RejectLeadHandler } from '../application/commands/RejectLeadHandler';
import { ConvertLeadToContactHandler } from '../application/commands/ConvertLeadToContactHandler';

// Query Handlers
import { ListLeadsHandler } from '../application/queries/ListLeadsHandler';
import { GetLeadHandler } from '../application/queries/GetLeadHandler';

import type { LeadRepository, ContactRepository, CompanyRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Lead Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class LeadHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createLeadHandler(): CreateLeadHandler {
    return new CreateLeadHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateLeadHandler(): UpdateLeadHandler {
    return new UpdateLeadHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  qualifyLeadHandler(): QualifyLeadHandler {
    return new QualifyLeadHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  rejectLeadHandler(): RejectLeadHandler {
    return new RejectLeadHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  convertLeadToContactHandler(): ConvertLeadToContactHandler {
    return new ConvertLeadToContactHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<CompanyRepository>(TOKENS.CompanyRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listLeadsHandler(): ListLeadsHandler {
    return new ListLeadsHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
    );
  }

  getLeadHandler(): GetLeadHandler {
    return new GetLeadHandler(
      this.container.resolve<LeadRepository>(TOKENS.LeadRepository),
    );
  }
}
