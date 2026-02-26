import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { CompanyHandlersFactory } from '../../../composition/company-handlers';
import { createFunction } from '../helpers';

import type {
  ListCompaniesRequestDto,
  ListCompaniesResponseDto,
} from './dtos/CompanyQueryDto';
import { validateListCompaniesInput } from './validators/companyQueryValidator';
import { serializeCompany } from './serializers';

export const listCompanies = createFunction(
  async (request: CallableRequest): Promise<ListCompaniesResponseDto> => {
    const input: ListCompaniesRequestDto = validateListCompaniesInput(request.data);

    return HttpAdapter.executeQuery(
      request,
      (container) => {
        const factory = new CompanyHandlersFactory(container);
        return factory.listCompaniesHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          query: input.query,
          status: input.status,
          ownerId: input.ownerId,
          tags: input.tags,
          voivodeship: input.voivodeship,
          limit: input.limit ?? 25,
          offset: input.offset ?? 0,
        });

        return {
          companies: result.companies.map(serializeCompany),
          total: result.total,
        };
      },
    );
  },
);
