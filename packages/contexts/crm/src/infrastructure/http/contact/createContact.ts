/**
 * Create Contact HTTP Function
 *
 * REFERENCE IMPLEMENTATION demonstrating:
 * - Dependency Injection via composition root
 * - Input validation at HTTP layer (Zod)
 * - Clear separation between HTTP DTOs and Application Commands
 * - Proper error handling and mapping via HttpAdapter
 *
 * This pattern should be copied for other CRM operations.
 */

import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { ContactHandlersFactory } from '../../../composition/contact-handlers';
import { createFunction } from '../helpers';

// HTTP Layer - DTOs and Validation
import type {
  CreateContactRequestDto,
  CreateContactResponseDto,
} from './dtos/CreateContactDto';
import { validateCreateContactInput } from './validators/createContactValidator';

export const createContact = createFunction(
  async (request: CallableRequest): Promise<CreateContactResponseDto> => {
    // Step 1: Validate and sanitize HTTP input
    const input: CreateContactRequestDto = validateCreateContactInput(request.data);

    // Step 2: Execute command via HttpAdapter with DI
    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ContactHandlersFactory(container);
        return factory.createContactHandler();
      },
      async (handler, _data, uid) => {
        // Step 3: Execute application command
        const result = await handler.execute({
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone,
          position: input.position,
          contactRole: input.contactRole as any, // validated by Zod
          preferredContactMethod: input.preferredContactMethod as any,
          companyId: input.companyId,
          notes: input.notes,
          tags: input.tags,
          ownerId: createUserId(uid),
        });

        // Step 4: Return HTTP response
        return { contactId: result.contactId as string };
      },
    );
  },
);
