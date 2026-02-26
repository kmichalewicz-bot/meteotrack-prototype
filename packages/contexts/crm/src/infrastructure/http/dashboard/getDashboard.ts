import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { DashboardHandlersFactory } from '../../../composition/dashboard-handlers';
import { createFunction } from '../helpers';

import type { GetDashboardRequestDto, DashboardDto } from './dtos/DashboardQueryDto';
import { validateGetDashboardInput } from './validators/dashboardQueryValidator';

export const getDashboard = createFunction(
  async (request: CallableRequest): Promise<DashboardDto> => {
    const input: GetDashboardRequestDto = validateGetDashboardInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new DashboardHandlersFactory(container);
        return factory.getDashboardHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute(input);

        return {
          totalOpenDeals: result.totalOpenDeals,
          totalOpenValue: result.totalOpenValue,
          wonDealsCount: result.wonDealsCount,
          wonDealsValue: result.wonDealsValue,
          lostDealsCount: result.lostDealsCount,
          totalDeals: result.totalDeals,
          dealsByStage: result.dealsByStage,
        };
      },
    );
  },
);
