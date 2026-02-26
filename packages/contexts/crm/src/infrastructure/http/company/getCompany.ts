import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { CompanyHandlersFactory } from '../../../composition/company-handlers';
import { createFunction } from '../helpers';

import type { GetCompanyRequestDto, CompanyDto } from './dtos/CompanyQueryDto';
import { validateGetCompanyInput } from './validators/companyQueryValidator';
import { serializeCompany } from './serializers';

export const getCompany = createFunction(
  async (request: CallableRequest): Promise<CompanyDto> => {
    const input: GetCompanyRequestDto = validateGetCompanyInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new CompanyHandlersFactory(container);
        return factory.getCompanyHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          companyId: input.companyId,
        });

        return serializeCompany(result);
      },
    );
  },
);
