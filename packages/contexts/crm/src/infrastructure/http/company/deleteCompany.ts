import type { CallableRequest } from 'firebase-functions/v2/https';

import { HttpAdapter } from '../HttpAdapter';
import { CompanyHandlersFactory } from '../../../composition/company-handlers';
import { createFunction } from '../helpers';

import type {
  DeleteCompanyRequestDto,
  DeleteCompanyResponseDto,
} from './dtos/DeleteCompanyDto';
import { validateDeleteCompanyInput } from './validators/deleteCompanyValidator';

export const deleteCompany = createFunction(
  async (request: CallableRequest): Promise<DeleteCompanyResponseDto> => {
    const input: DeleteCompanyRequestDto = validateDeleteCompanyInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new CompanyHandlersFactory(container);
        return factory.deleteCompanyHandler();
      },
      async (handler, _data, _uid) => {
        const result = await handler.execute({
          companyId: input.companyId,
        });

        return { success: result.success };
      },
    );
  },
);
