import { createContactId } from '@meteotrack/shared-kernel';
import type { Contact } from '../../domain/entities/Contact';
import type { ContactRepository } from '../../domain/ports/driven';
import { ContactNotFoundError } from '../../domain/errors';

export interface GetContactQuery {
  contactId: string;
}

export type GetContactResult = Contact;

export class GetContactHandler {
  constructor(private readonly contactRepo: ContactRepository) {}

  async execute(query: GetContactQuery): Promise<GetContactResult> {
    const contactId = createContactId(query.contactId);
    const contact = await this.contactRepo.findById(contactId);

    if (!contact) {
      throw new ContactNotFoundError(query.contactId);
    }

    return contact;
  }
}
