import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { ActivityHandlersFactory } from '../../../composition/activity-handlers';
import { createFunction } from '../helpers';

export const getSalesAnalytics = createFunction(
  async (request: CallableRequest) => {
    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new ActivityHandlersFactory(container);
        return factory.getSalesAnalyticsHandler();
      },
      async (handler) => {
        return handler.execute();
      },
    );
  },
);
