import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ContactHandlersFactory } from '../../../composition/contact-handlers';
import { createFunction } from '../helpers';
import { serializeContact } from './serializers';

import type { ListContactsResponseDto } from './dtos/ContactQueryDto';
import { validateListContactsInput } from './validators/contactQueryValidator';

export const listContacts = createFunction(
  async (request: CallableRequest): Promise<ListContactsResponseDto> => {
    const input = validateListContactsInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new ContactHandlersFactory(container);
        return factory.listContactsHandler();
      },
      async (handler) => {
        const result = await handler.execute({
          query: input.query,
          status: input.status as any,
          ownerId: input.ownerId,
          companyId: input.companyId,
          tags: input.tags,
          limit: input.limit ?? 25,
          offset: input.offset ?? 0,
        });

        return {
          contacts: result.contacts.map(serializeContact),
          total: result.total,
        };
      },
    );
  },
);
