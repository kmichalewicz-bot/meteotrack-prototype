import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { CompanyHandlersFactory } from '../../../composition/company-handlers';
import { createFunction } from '../helpers';

import type {
  UpdateCompanyRequestDto,
  UpdateCompanyResponseDto,
} from './dtos/UpdateCompanyDto';
import { validateUpdateCompanyInput } from './validators/updateCompanyValidator';

export const updateCompany = createFunction(
  async (request: CallableRequest): Promise<UpdateCompanyResponseDto> => {
    const input: UpdateCompanyRequestDto = validateUpdateCompanyInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new CompanyHandlersFactory(container);
        return factory.updateCompanyHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          companyId: input.companyId,
          name: input.name,
          nip: input.nip,
          legalEntityType: input.legalEntityType as any,
          address: input.address,
          totalHectares: input.totalHectares,
          mainCrops: input.mainCrops,
          farmCount: input.farmCount,
          website: input.website,
          notes: input.notes,
          meteotrackAccountId: input.meteotrackAccountId,
        });

        return { success: result.success };
      },
    );
  },
);
