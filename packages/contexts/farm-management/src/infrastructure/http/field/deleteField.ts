import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFieldId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { FieldHandlersFactory } from '../../../composition/field-handlers';
import { createFunction, requireFarmPermission } from '../helpers';
import { validateDeleteFieldInput } from './validators';
import type { DeleteFieldRequestDto } from './dtos/FieldQueryDto';

export const deleteField = createFunction(
  async (request: CallableRequest) => {
    // Step 1: Validate input
    const input: DeleteFieldRequestDto = validateDeleteFieldInput(request.data);

    // Step 2: Execute command via HttpAdapter with DI
    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new FieldHandlersFactory(container);
        return factory.deleteFieldHandler();
      },
      async (handler, _data) => {
        // Step 3a: RBAC permission check
        const farmId = (request.data as { farmId?: string }).farmId;
        if (farmId) {
          requireFarmPermission(request, farmId, 'farm.field.delete');
        }

        // Step 3b: Execute application command
        await handler.execute({
          fieldId: createFieldId(input.fieldId),
        });

        // Step 4: Return response
        return { success: true };
      },
    );
  },
);
