import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ContactHandlersFactory } from '../../../composition/contact-handlers';
import { createFunction } from '../helpers';

import type { DeleteContactResponseDto } from './dtos/ContactQueryDto';
import { validateDeleteContactInput } from './validators/contactQueryValidator';

export const deleteContact = createFunction(
  async (request: CallableRequest): Promise<DeleteContactResponseDto> => {
    const input = validateDeleteContactInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ContactHandlersFactory(container);
        return factory.deleteContactHandler();
      },
      async (handler) => {
        const result = await handler.execute({
          contactId: input.contactId,
        });

        return { success: result.success };
      },
    );
  },
);
