/**
 * Contact Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateContactHandler } from '../application/commands/CreateContactHandler';
import { UpdateContactHandler } from '../application/commands/UpdateContactHandler';
import { DeleteContactHandler } from '../application/commands/DeleteContactHandler';

// Query Handlers
import { ListContactsHandler } from '../application/queries/ListContactsHandler';
import { GetContactHandler } from '../application/queries/GetContactHandler';

import type { ContactRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Contact Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class ContactHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createContactHandler(): CreateContactHandler {
    return new CreateContactHandler(
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateContactHandler(): UpdateContactHandler {
    return new UpdateContactHandler(
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  deleteContactHandler(): DeleteContactHandler {
    return new DeleteContactHandler(
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listContactsHandler(): ListContactsHandler {
    return new ListContactsHandler(
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
    );
  }

  getContactHandler(): GetContactHandler {
    return new GetContactHandler(
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
    );
  }
}
