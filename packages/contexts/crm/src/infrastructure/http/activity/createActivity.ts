import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { ActivityHandlersFactory } from '../../../composition/activity-handlers';
import { createFunction } from '../helpers';

import type {
  CreateActivityRequestDto,
  CreateActivityResponseDto,
} from './dtos/CreateActivityDto';
import { validateCreateActivityInput } from './validators/createActivityValidator';

export const createActivity = createFunction(
  async (request: CallableRequest): Promise<CreateActivityResponseDto> => {
    const input: CreateActivityRequestDto = validateCreateActivityInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new ActivityHandlersFactory(container);
        return factory.createActivityHandler();
      },
      async (handler, _data, uid) => {
        const result = await handler.execute({
          type: input.type,
          subject: input.subject,
          body: input.body,
          contactId: input.contactId,
          companyId: input.companyId,
          dealId: input.dealId,
          quoteId: input.quoteId,
          callDuration: input.callDuration,
          callDirection: input.callDirection,
          createdBy: createUserId(uid),
          assignedTo: input.assignedTo,
          dueDate: input.dueDate as any,
          source: input.source,
        });

        return { activityId: result.activityId as string };
      },
    );
  },
);
