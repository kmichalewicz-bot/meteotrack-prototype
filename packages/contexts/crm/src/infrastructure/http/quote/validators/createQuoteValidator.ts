import { z } from 'zod';
import type { CreateQuoteRequestDto } from '../dtos/CreateQuoteDto';
import { parseWithZod } from '../../validators/zodHelper';

const TimestampSchema = z.object({
  seconds: z.number().int(),
  nanoseconds: z.number().int(),
});

const LineItemSchema = z.object({
  id: z.string().trim().min(1),
  productId: z.string().trim().min(1),
  productName: z.string().trim().min(1),
  description: z.string(),
  farmName: z.string().nullable(),
  quantity: z.number().nonnegative(),
  quantityUnit: z.string().trim().min(1),
  unitPriceNet: z.number().nonnegative(),
  unitCost: z.number().nonnegative().nullable(),
  discountPercent: z.number().min(0).max(100),
  discountAmount: z.number(),
  totalNet: z.number(),
  totalCost: z.number().nullable(),
  marginNet: z.number().nullable(),
  vatRate: z.number().min(0).max(100),
  vatAmount: z.number(),
  totalGross: z.number(),
  sortOrder: z.number().int().nonnegative(),
});

const CreateQuoteSchema = z.object({
  dealId: z.string().trim().min(1),
  companyId: z.string().trim().min(1),
  contactId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  season: z.string().trim().min(1).max(50),
  validUntil: TimestampSchema,
  paymentTerms: z.string().trim().min(1).max(500),
  templateId: z.string().trim().min(1),
  lineItems: z.array(LineItemSchema).optional(),
  fieldScopes: z.array(z.object({
    fieldId: z.string().nullable(),
    fieldName: z.string().trim().min(1),
    areaHa: z.number().positive(),
    zones: z.array(z.object({
      zoneId: z.string().nullable(),
      zoneName: z.string().trim().min(1),
      zoneAreaHa: z.number().positive(),
      zoneIndex: z.number().int().nonnegative(),
      soilType: z.string().nullable(),
      products: z.array(z.object({
        productId: z.string().trim().min(1),
        productName: z.string().trim().min(1),
        serviceType: z.string().nullable(),
        isPerHa: z.boolean().default(false),
        quantity: z.number().nonnegative(),
        unit: z.string().trim().min(1),
        unitPrice: z.number().nonnegative(),
        discountPercent: z.number().min(0).max(100),
        discountType: z.enum(['percentage', 'fixed', 'none']).default('none'),
        discountValue: z.number().nonnegative().default(0),
        discountAmount: z.number().default(0),
        vatRate: z.number().min(0).max(100),
        lineNet: z.number(),
        lineVat: z.number(),
        lineGross: z.number(),
      })),
    })),
    subtotalNet: z.number(),
    subtotalVat: z.number(),
    subtotalGross: z.number(),
  })).optional(),
  paymentSchedule: z.array(z.object({
    name: z.string().trim().min(1).max(200),
    dueDate: TimestampSchema,
    amount: z.number().nonnegative(),
    sortOrder: z.number().int().nonnegative(),
  })).optional(),
  discountType: z.enum(['percentage', 'fixed', 'none']).optional(),
  discountValue: z.number().nonnegative().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export function validateCreateQuoteInput(data: any): CreateQuoteRequestDto {
  return parseWithZod(CreateQuoteSchema, data);
}
