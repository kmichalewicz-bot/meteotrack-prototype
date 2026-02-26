import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import type { CreateLeadResponseDto } from './dtos/LeadDto';
import { validateCreateLeadInput } from './validators/leadValidator';

export const createLead = createFunction(
  async (request: CallableRequest): Promise<CreateLeadResponseDto> => {
    const input = validateCreateLeadInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.createLeadHandler();
      },
      async (handler, _data, uid) => {
        const result = await handler.execute({
          phoneNumber: input.phoneNumber,
          firstName: input.firstName,
          lastName: input.lastName,
          regionId: input.regionId,
          estimatedHectares: input.estimatedHectares,
          estimatedCropTypes: input.estimatedCropTypes,
          source: input.source as any,
          assignedTo: input.assignedTo,
          campaignId: input.campaignId,
          notes: input.notes,
          tags: input.tags,
          ownerId: createUserId(uid),
        });
        return { leadId: result.leadId as string };
      },
    );
  },
);
