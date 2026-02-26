/**
 * Create Field HTTP Function
 *
 * This is a REFERENCE IMPLEMENTATION demonstrating:
 * - Dependency Injection via composition root
 * - Input validation at HTTP layer
 * - Clear separation between HTTP DTOs and Application Commands
 * - Proper error handling and mapping
 *
 * Copy this pattern to other operations.
 */

import type { CallableRequest } from 'firebase-functions/v2/https';
import { createFarmId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { FieldHandlersFactory } from '../../../composition/field-handlers';
import { TOKENS } from '../../../composition/tokens';
import type { FreemiumGuard } from '../../../application/FreemiumGuard';
import { createFunction, resolveAccountId, requireFarmPermission } from '../helpers';

// HTTP Layer - DTOs and Validation
import type {
  CreateFieldRequestDto,
  CreateFieldResponseDto,
} from './dtos/CreateFieldDto';
import { validateCreateFieldInput } from './validators/createFieldValidator';

export const createField = createFunction(
  async (request: CallableRequest): Promise<CreateFieldResponseDto> => {
    // Step 1: Validate and sanitize HTTP input
    const input: CreateFieldRequestDto = validateCreateFieldInput(request.data);

    // Step 2: Execute command via HttpAdapter with DI
    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new FieldHandlersFactory(container);
        const handler = factory.createFieldHandler();
        const guard = container.resolve<FreemiumGuard>(TOKENS.FreemiumGuard);

        return { handler, guard }; // Both needed for quota validation
      },
      async ({ handler, guard }, _data, uid) => {
        const accountId = resolveAccountId(request);

        // Step 3a: RBAC permission check
        requireFarmPermission(request, input.farmId, 'farm.field.create');

        // Step 3b: Business rules validation (Freemium check)
        await guard.assertCanAddFields(
          accountId,
          1,
          input.areaHectares ?? 0,
        );

        // Step 4: Execute application command
        const result = await handler.execute({
          farmId: createFarmId(input.farmId),
          accountId,
          name: input.name,
          displayColor: input.displayColor,
          boundary: input.boundary,
          boundarySource: input.boundarySource,
          areaHectares: input.areaHectares,
          centroid: input.centroid,
          soilCategory: input.soilCategory,
          createdBy: uid,
        });

        // Step 5: Return HTTP response
        return { fieldId: result.fieldId as string };
      },
    );
  },
);
