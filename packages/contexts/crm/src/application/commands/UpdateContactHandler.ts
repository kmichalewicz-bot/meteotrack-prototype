import { createContactId } from '@meteotrack/shared-kernel';
import type { ContactRoleType, PreferredContactMethod } from '../../domain/entities/Contact';
import type { ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { ContactNotFoundError } from '../../domain/errors';

export interface UpdateContactCommand {
  contactId: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  contactRole?: ContactRoleType;
  preferredContactMethod?: PreferredContactMethod;
  notes?: string | null;
}

export interface UpdateContactResult {
  success: boolean;
}

export class UpdateContactHandler {
  constructor(
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateContactCommand): Promise<UpdateContactResult> {
    const contactId = createContactId(cmd.contactId);
    const contact = await this.contactRepo.findById(contactId);

    if (!contact) {
      throw new ContactNotFoundError(cmd.contactId);
    }

    contact.updateDetails({
      firstName: cmd.firstName,
      lastName: cmd.lastName,
      email: cmd.email,
      phone: cmd.phone,
      position: cmd.position,
      contactRole: cmd.contactRole,
      preferredContactMethod: cmd.preferredContactMethod,
      notes: cmd.notes,
    });

    await this.contactRepo.save(contact);

    await this.eventPublisher.publishMany(contact.clearDomainEvents());

    return { success: true };
  }
}
