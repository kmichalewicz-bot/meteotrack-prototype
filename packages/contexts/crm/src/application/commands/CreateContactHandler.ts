import { createContactId, createCompanyId } from '@meteotrack/shared-kernel';
import type { ContactId, UserId } from '@meteotrack/shared-kernel';
import { Contact } from '../../domain/entities/Contact';
import type { ContactRoleType, PreferredContactMethod } from '../../domain/entities/Contact';
import type { ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateContactCommand {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  contactRole: ContactRoleType;
  preferredContactMethod: PreferredContactMethod;
  companyId?: string | null;
  notes?: string | null;
  tags?: string[];
  ownerId: UserId;
}

export interface CreateContactResult {
  contactId: ContactId;
}

export class CreateContactHandler {
  constructor(
    private readonly contactRepo: ContactRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateContactCommand): Promise<CreateContactResult> {
    const contactId = createContactId(crypto.randomUUID());

    const contact = Contact.create({
      id: contactId,
      firstName: cmd.firstName,
      lastName: cmd.lastName,
      email: cmd.email,
      phone: cmd.phone,
      position: cmd.position,
      contactRole: cmd.contactRole,
      preferredContactMethod: cmd.preferredContactMethod,
      companyId: cmd.companyId ? createCompanyId(cmd.companyId) : null,
      notes: cmd.notes,
      tags: cmd.tags,
      ownerId: cmd.ownerId,
    });

    await this.contactRepo.save(contact);

    await this.eventPublisher.publishMany(contact.clearDomainEvents());

    return { contactId };
  }
}
