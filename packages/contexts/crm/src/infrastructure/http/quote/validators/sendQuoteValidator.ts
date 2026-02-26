import { z } from 'zod';
import type { SendQuoteRequestDto } from '../dtos/SendQuoteDto';
import { parseWithZod } from '../../validators/zodHelper';

const SendQuoteSchema = z.object({
  quoteId: z.string().trim().min(1),
});

export function validateSendQuoteInput(data: any): SendQuoteRequestDto {
  return parseWithZod(SendQuoteSchema, data);
}
