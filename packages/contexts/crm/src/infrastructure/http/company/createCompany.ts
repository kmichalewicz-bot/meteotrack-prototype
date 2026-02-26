import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { CompanyHandlersFactory } from '../../../composition/company-handlers';
import { createFunction } from '../helpers';

import type {
  CreateCompanyRequestDto,
  CreateCompanyResponseDto,
} from './dtos/CreateCompanyDto';
import { validateCreateCompanyInput } from './validators/createCompanyValidator';

export const createCompany = createFunction(
  async (request: CallableRequest): Promise<CreateCompanyResponseDto> => {
    const input: CreateCompanyRequestDto = validateCreateCompanyInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new CompanyHandlersFactory(container);
        return factory.createCompanyHandler();
      },
      async (handler, _data, uid) => {
        const result = await handler.execute({
          name: input.name,
          nip: input.nip,
          legalEntityType: input.legalEntityType as any,
          address: input.address,
          totalHectares: input.totalHectares,
          mainCrops: input.mainCrops,
          farmCount: input.farmCount,
          website: input.website,
          notes: input.notes,
          tags: input.tags,
          ownerId: createUserId(uid),
          meteotrackAccountId: input.meteotrackAccountId,
        });

        return { companyId: result.companyId as string };
      },
    );
  },
);
