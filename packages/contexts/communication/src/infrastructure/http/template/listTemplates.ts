import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { TemplateHandlersFactory } from '../../../composition/template-handlers';
import { createFunction } from '../helpers';

export const listTemplates = createFunction(
  async (request: CallableRequest) => {
    const input = (request.data ?? {}) as {
      channel?: string;
      activeOnly?: boolean;
    };

    return HttpAdapter.executeQuery(
      request,
      (container) => new TemplateHandlersFactory(container).listTemplatesHandler(),
      async (handler) => {
        return handler.execute({
          channel: input.channel as 'whatsapp' | 'sms' | 'email' | undefined,
          activeOnly: input.activeOnly,
        });
      },
    );
  },
);
