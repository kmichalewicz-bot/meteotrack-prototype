import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { FieldHandlersFactory } from '../../../composition/field-handlers';
import { createFunction, resolveAccountId, requireFarmPermission } from '../helpers';
import { validateListFieldsInput } from './validators';
import type { ListFieldsRequestDto } from './dtos/FieldQueryDto';

export const listFields = createFunction(
  async (request: CallableRequest) => {
    // Step 1: Validate input
    const input: ListFieldsRequestDto = validateListFieldsInput(request.data);

    // Step 2: Execute query via HttpAdapter with DI
    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new FieldHandlersFactory(container);
        return factory.listFieldsByFarmHandler();
      },
      async (handler, _data) => {
        const accountId = resolveAccountId(request);

        // Step 3a: RBAC permission check
        requireFarmPermission(request, input.farmId, 'farm.field.read');

        // Step 3b: Execute application query
        const fields = await handler.execute({
          farmId: createFarmId(input.farmId),
          accountId,
        });

        // Step 4: Return response
        return { fields };
      },
    );
  },
);
