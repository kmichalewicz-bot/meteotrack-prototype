import { createContactId } from '@meteotrack/shared-kernel';
import type { ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { ContactNotFoundError } from '../../domain/errors';

export interface DeleteContactCommand {
  contactId: string;
}

export interface DeleteContactResult {
  success: boolean;
}

export class DeleteContactHandler {
  constructor(
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: DeleteContactCommand): Promise<DeleteContactResult> {
    const contactId = createContactId(cmd.contactId);
    const contact = await this.contactRepo.findById(contactId);

    if (!contact) {
      throw new ContactNotFoundError(cmd.contactId);
    }

    contact.archive();
    await this.contactRepo.save(contact);

    await this.eventPublisher.publishMany(contact.clearDomainEvents());

    return { success: true };
  }
}
