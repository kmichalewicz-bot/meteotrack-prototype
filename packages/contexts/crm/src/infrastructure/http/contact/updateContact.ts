import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ContactHandlersFactory } from '../../../composition/contact-handlers';
import { createFunction } from '../helpers';

import type {
  UpdateContactRequestDto,
  UpdateContactResponseDto,
} from './dtos/UpdateContactDto';
import { validateUpdateContactInput } from './validators/updateContactValidator';

export const updateContact = createFunction(
  async (request: CallableRequest): Promise<UpdateContactResponseDto> => {
    const input: UpdateContactRequestDto = validateUpdateContactInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ContactHandlersFactory(container);
        return factory.updateContactHandler();
      },
      async (handler) => {
        const result = await handler.execute({
          contactId: input.contactId,
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone,
          position: input.position,
          contactRole: input.contactRole as any,
          preferredContactMethod: input.preferredContactMethod as any,
          notes: input.notes,
        });

        return { success: result.success };
      },
    );
  },
);
