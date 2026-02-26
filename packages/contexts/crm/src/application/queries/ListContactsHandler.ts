import type { Contact, ContactStatus } from '../../domain/entities/Contact';
import type { ContactRepository, ContactSearchFilters } from '../../domain/ports/driven';

export interface ListContactsQuery {
  query?: string | null;
  status?: ContactStatus;
  ownerId?: string;
  companyId?: string;
  tags?: string[];
  limit: number;
  offset: number;
}

export interface ListContactsResult {
  contacts: ReadonlyArray<Contact>;
  total: number;
}

export class ListContactsHandler {
  constructor(private readonly contactRepo: ContactRepository) {}

  async execute(query: ListContactsQuery): Promise<ListContactsResult> {
    const filters: ContactSearchFilters = {
      status: query.status,
      ownerId: query.ownerId,
      companyId: query.companyId,
      tags: query.tags,
    };

    const result = await this.contactRepo.search(
      query.query ?? null,
      filters,
      query.limit,
      query.offset,
    );

    return result;
  }
}
