import type { CallableRequest } from 'firebase-functions/v2/https';
import { createCrmProductId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction } from '../helpers';

import type {
  UpdateQuoteRequestDto,
  UpdateQuoteResponseDto,
} from './dtos/UpdateQuoteDto';
import { validateUpdateQuoteInput } from './validators/updateQuoteValidator';
import type { QuoteLineItemProps, QuoteFieldScopeProps, PaymentInstallmentProps } from '../../../domain/entities/Quote';
import { createCrmProductId as toCrmProductId } from '@meteotrack/shared-kernel';

export const updateQuote = createFunction(
  async (request: CallableRequest): Promise<UpdateQuoteResponseDto> => {
    const input: UpdateQuoteRequestDto = validateUpdateQuoteInput(request.data);

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.updateQuoteHandler();
      },
      async (handler, _data, _uid) => {
        // Convert DTO lineItems to domain lineItems (productId: string -> CrmProductId)
        const lineItems: QuoteLineItemProps[] | undefined = input.lineItems?.map(
          (item) => ({
            ...item,
            productId: createCrmProductId(item.productId),
          }),
        );

        // Convert DTO fieldScopes to domain fieldScopes
        const fieldScopes: QuoteFieldScopeProps[] | undefined = input.fieldScopes?.map(
          (fs) => ({
            ...fs,
            zones: fs.zones.map((z) => ({
              ...z,
              products: z.products.map((p) => ({
                ...p,
                productId: toCrmProductId(p.productId),
              })),
            })),
          }),
        );

        const paymentSchedule: PaymentInstallmentProps[] | undefined =
          input.paymentSchedule as PaymentInstallmentProps[] | undefined;

        const result = await handler.execute({
          quoteId: input.quoteId,
          title: input.title,
          season: input.season,
          validUntil: input.validUntil as any,
          paymentTerms: input.paymentTerms,
          notes: input.notes,
          templateId: input.templateId,
          lineItems,
          fieldScopes,
          paymentSchedule,
          discountType: input.discountType,
          discountValue: input.discountValue,
        });

        return { success: result.success };
      },
    );
  },
);
