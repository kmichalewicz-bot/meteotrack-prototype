import { z } from 'zod';
import type {
  ListQuotesRequestDto,
  GetQuoteRequestDto,
  GetQuoteByTokenRequestDto,
} from '../dtos/QuoteQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListQuotesSchema = z.object({
  dealId: z.string().trim().min(1),
});

const GetQuoteSchema = z.object({
  quoteId: z.string().trim().min(1),
});

const GetQuoteByTokenSchema = z.object({
  token: z.string().trim().min(1),
});

export function validateListQuotesInput(data: any): ListQuotesRequestDto {
  return parseWithZod(ListQuotesSchema, data);
}

export function validateGetQuoteInput(data: any): GetQuoteRequestDto {
  return parseWithZod(GetQuoteSchema, data);
}

export function validateGetQuoteByTokenInput(data: any): GetQuoteByTokenRequestDto {
  return parseWithZod(GetQuoteByTokenSchema, data);
}
