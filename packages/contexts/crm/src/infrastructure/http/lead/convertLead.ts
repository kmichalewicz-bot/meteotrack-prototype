import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId } from '@meteotrack/shared-kernel';
import { HttpAdapter } from '../HttpAdapter';
import { LeadHandlersFactory } from '../../../composition/lead-handlers';
import { createFunction } from '../helpers';
import type { ConvertLeadResponseDto } from './dtos/LeadDto';
import { validateConvertLeadInput } from './validators/leadValidator';
import type { ContactRoleType, PreferredContactMethod } from '../../../domain/entities/Contact';
import type { LegalEntityType, AddressProps } from '../../../domain/entities/Company';

export const convertLead = createFunction(
  async (request: CallableRequest): Promise<ConvertLeadResponseDto> => {
    const input = validateConvertLeadInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new LeadHandlersFactory(container);
        return factory.convertLeadToContactHandler();
      },
      async (handler, _data, uid) => {
        const address: AddressProps = {
          street: input.address.street ?? null,
          city: input.address.city,
          postalCode: input.address.postalCode ?? null,
          voivodeship: input.address.voivodeship ?? null,
          powiat: input.address.powiat ?? null,
          gmina: input.address.gmina ?? null,
        };

        const result = await handler.execute({
          leadId: input.leadId,
          contactRole: input.contactRole as ContactRoleType,
          preferredContactMethod: input.preferredContactMethod as PreferredContactMethod,
          email: input.email,
          companyName: input.companyName,
          legalEntityType: input.legalEntityType as LegalEntityType,
          address,
          totalHectares: input.totalHectares,
          mainCrops: input.mainCrops,
          nip: input.nip,
          ownerId: createUserId(uid),
        });
        return {
          contactId: result.contactId as string,
          companyId: result.companyId as string,
        };
      },
    );
  },
);
