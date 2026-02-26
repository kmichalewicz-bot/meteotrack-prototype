import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFieldId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { FieldHandlersFactory } from '../../../composition/field-handlers';
import { createFunction, resolveAccountId, requireFarmPermission } from '../helpers';
import { validateUpdateFieldDetailsInput } from './validators';
import type { UpdateFieldDetailsRequestDto } from './dtos/UpdateFieldDto';

export const updateFieldDetails = createFunction(
  async (request: CallableRequest) => {
    // Step 1: Validate input
    const input: UpdateFieldDetailsRequestDto =
      validateUpdateFieldDetailsInput(request.data);

    // Step 2: Execute command via HttpAdapter with DI
    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new FieldHandlersFactory(container);
        return factory.updateFieldDetailsHandler();
      },
      async (handler, _data) => {
        const accountId = resolveAccountId(request);

        // Step 3a: RBAC permission check
        const farmId = (request.data as { farmId?: string }).farmId;
        if (farmId) {
          requireFarmPermission(request, farmId, 'farm.field.update');
        }

        // Step 3b: Execute application command
        await handler.execute({
          fieldId: createFieldId(input.fieldId),
          accountId,
          name: input.name,
          displayColor: input.displayColor,
          soilCategory: input.soilCategory,
        });

        // Step 4: Return response
        return { success: true };
      },
    );
  },
);
