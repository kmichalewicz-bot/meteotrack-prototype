import { z } from 'zod';
import type { UpdateCompanyRequestDto } from '../dtos/UpdateCompanyDto';
import { parseWithZod } from '../../validators/zodHelper';

const AddressSchema = z.object({
  street: z.string().trim().nullable(),
  city: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().nullable(),
  voivodeship: z.string().trim().nullable(),
  powiat: z.string().trim().nullable(),
  gmina: z.string().trim().nullable(),
});

const UpdateCompanySchema = z.object({
  companyId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(200).optional(),
  nip: z.string().trim().max(20).nullable().optional(),
  legalEntityType: z
    .enum(['sole_proprietor', 'sp_z_oo', 'spolka_cywilna', 'spoldzielnia', 'other'])
    .optional(),
  address: AddressSchema.optional(),
  totalHectares: z.number().nonnegative().nullable().optional(),
  mainCrops: z.array(z.string()).optional(),
  farmCount: z.number().int().nonnegative().optional(),
  website: z.string().url().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  meteotrackAccountId: z.string().trim().nullable().optional(),
});

export function validateUpdateCompanyInput(data: any): UpdateCompanyRequestDto {
  return parseWithZod(UpdateCompanySchema, data);
}
