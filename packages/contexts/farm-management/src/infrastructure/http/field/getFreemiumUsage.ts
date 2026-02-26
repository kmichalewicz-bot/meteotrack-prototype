import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { TOKENS } from '../../../composition/tokens';
import type { FreemiumGuard } from '../../../application/FreemiumGuard';
import { createFunction, resolveAccountId } from '../helpers';

export const getFreemiumUsage = createFunction(
  async (request: CallableRequest) => {
    return HttpAdapter.executeQuery(
      request,
      (container) => container.resolve<FreemiumGuard>(TOKENS.FreemiumGuard),
      async (guard, _data) => {
        const accountId = resolveAccountId(request);
        const usage = await guard.getUsage(accountId);

        return { usage };
      },
    );
  },
);
