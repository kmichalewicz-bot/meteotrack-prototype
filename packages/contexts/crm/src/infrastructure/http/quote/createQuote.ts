import type { CallableRequest } from 'firebase-functions/v2/https';
import { createUserId, createCrmProductId } from '@meteotrack/shared-kernel';

import { HttpAdapter } from '../HttpAdapter';
import { QuoteHandlersFactory } from '../../../composition/quote-handlers';
import { createFunction, getDb } from '../helpers';
import { crmConfigDoc } from '../../persistence/collections';

import type {
  CreateQuoteRequestDto,
  CreateQuoteResponseDto,
} from './dtos/CreateQuoteDto';
import { validateCreateQuoteInput } from './validators/createQuoteValidator';
import type { QuoteLineItemProps, QuoteFieldScopeProps, PaymentInstallmentProps } from '../../../domain/entities/Quote';
import { createCrmProductId as toCrmProductId } from '@meteotrack/shared-kernel';

export const createQuote = createFunction(
  async (request: CallableRequest): Promise<CreateQuoteResponseDto> => {
    const input: CreateQuoteRequestDto = validateCreateQuoteInput(request.data);

    // Generate quote number with atomic counter (outside HttpAdapter)
    const db = getDb();
    const configRef = crmConfigDoc(db);
    const year = new Date().getFullYear();

    let quoteNumber: string = '';
    await db.runTransaction(async (tx) => {
      const configSnap = await tx.get(configRef);
      const currentCounter = configSnap.exists
        ? ((configSnap.data()?.quoteCounter ?? 0) as number)
        : 0;
      const nextCounter = currentCounter + 1;
      tx.set(configRef, { quoteCounter: nextCounter, lastQuoteYear: year }, { merge: true });
      quoteNumber = `Q-${year}-${nextCounter.toString().padStart(5, '0')}`;
    });

    return HttpAdapter.executeCommand(
      request,
      (container) => {
        const factory = new QuoteHandlersFactory(container);
        return factory.createQuoteHandler();
      },
      async (handler, _data, uid) => {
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

        // Convert DTO paymentSchedule
        const paymentSchedule: PaymentInstallmentProps[] | undefined =
          input.paymentSchedule as PaymentInstallmentProps[] | undefined;

        const result = await handler.execute({
          quoteNumber,
          dealId: input.dealId,
          companyId: input.companyId,
          contactId: input.contactId,
          ownerId: createUserId(uid),
          title: input.title,
          season: input.season,
          validUntil: input.validUntil as any,
          paymentTerms: input.paymentTerms,
          templateId: input.templateId,
          lineItems,
          fieldScopes,
          paymentSchedule,
          discountType: input.discountType,
          discountValue: input.discountValue,
          notes: input.notes,
        });

        return {
          quoteId: result.quoteId as string,
          quoteNumber: result.quoteNumber,
        };
      },
    );
  },
);
