import { z } from 'zod';
import type { UpdateDealRequestDto } from '../dtos/UpdateDealDto';
import { parseWithZod } from '../../validators/zodHelper';

const TimestampSchema = z.object({
  seconds: z.number().int(),
  nanoseconds: z.number().int(),
});

const LineItemSchema = z.object({
  id: z.string().trim().min(1),
  productId: z.string().trim().min(1),
  productName: z.string().trim().min(1),
  farmName: z.string().nullable(),
  farmHectares: z.number().nonnegative().nullable(),
  quantity: z.number().nonnegative(),
  quantityUnit: z.string().trim().min(1),
  unitPrice: z.number().nonnegative(),
  unitCost: z.number().nonnegative().nullable(),
  discountPercent: z.number().min(0).max(100),
  totalNet: z.number(),
  totalCost: z.number().nullable(),
  marginNet: z.number().nullable(),
  sortOrder: z.number().int().nonnegative(),
});

const UpdateDealSchema = z.object({
  dealId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(200).optional(),
  season: z.string().trim().min(1).max(50).optional(),
  expectedCloseDate: TimestampSchema.nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  tags: z.array(z.string()).optional(),
  lineItems: z.array(LineItemSchema).optional(),
});

export function validateUpdateDealInput(data: any): UpdateDealRequestDto {
  return parseWithZod(UpdateDealSchema, data);
}
