import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFieldId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { FieldHandlersFactory } from '../../../composition/field-handlers';
import { createFunction, requireFarmPermission } from '../helpers';
import { validateGetFieldDetailInput } from './validators';
import type { GetFieldDetailRequestDto } from './dtos/FieldQueryDto';

export const getFieldDetail = createFunction(
  async (request: CallableRequest) => {
    // Step 1: Validate input
    const input: GetFieldDetailRequestDto =
      validateGetFieldDetailInput(request.data);

    // Step 2: Execute query via HttpAdapter with DI
    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new FieldHandlersFactory(container);
        return factory.getFieldDetailHandler();
      },
      async (handler, _data) => {
        // Step 3a: RBAC permission check
        const farmId = (request.data as { farmId?: string }).farmId;
        if (farmId) {
          requireFarmPermission(request, farmId, 'farm.field.read');
        }

        // Step 3b: Execute application query
        const detail = await handler.execute({
          fieldId: createFieldId(input.fieldId),
        });

        // Step 4: Return response
        return { field: detail };
      },
    );
  },
);
