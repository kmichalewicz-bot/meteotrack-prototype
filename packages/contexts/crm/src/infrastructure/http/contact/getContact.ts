import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ContactHandlersFactory } from '../../../composition/contact-handlers';
import { createFunction } from '../helpers';
import { serializeContact } from './serializers';

import type { GetContactResponseDto } from './dtos/ContactQueryDto';
import { validateGetContactInput } from './validators/contactQueryValidator';

export const getContact = createFunction(
  async (request: CallableRequest): Promise<GetContactResponseDto> => {
    const input = validateGetContactInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new ContactHandlersFactory(container);
        return factory.getContactHandler();
      },
      async (handler) => {
        const result = await handler.execute({
          contactId: input.contactId,
        });

        return serializeContact(result);
      },
    );
  },
);
