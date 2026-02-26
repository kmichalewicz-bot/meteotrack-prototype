import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { ActivityHandlersFactory } from '../../../composition/activity-handlers';
import { createFunction } from '../helpers';

import type {
  ListActivitiesRequestDto,
  ListActivitiesResponseDto,
} from './dtos/ActivityQueryDto';
import { validateListActivitiesInput } from './validators/activityQueryValidator';
import { serializeActivity } from './serializers';

export const listActivities = createFunction(
  async (request: CallableRequest): Promise<ListActivitiesResponseDto> => {
    const input: ListActivitiesRequestDto = validateListActivitiesInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new ActivityHandlersFactory(container);
        return factory.listActivitiesHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          contactId: input.contactId,
          companyId: input.companyId,
          dealId: input.dealId,
        });

        return {
          activities: result.activities.map(serializeActivity),
        };
      },
    );
  },
);
