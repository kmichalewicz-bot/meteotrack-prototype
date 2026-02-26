import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpAdapter } from '../HttpAdapter';
import { TemplateHandlersFactory } from '../../../composition/template-handlers';
import { createFunction } from '../helpers';

export const createTemplate = createFunction(
  async (request: CallableRequest) => {
    const input = request.data as {
      name: string;
      channel: string;
      body: string;
      variables?: string[];
      category?: string;
    };

    return HttpAdapter.executeCommand(
      request,
      (container) => new TemplateHandlersFactory(container).createTemplateHandler(),
      async (handler) => {
        const result = await handler.execute({
          name: input.name,
          channel: input.channel as 'whatsapp' | 'sms' | 'email',
          body: input.body,
          variables: input.variables,
          category: input.category as 'follow_up' | 'welcome' | 'appointment' | 'custom' | undefined,
        });
        return { templateId: result.templateId as string };
      },
    );
  },
);
