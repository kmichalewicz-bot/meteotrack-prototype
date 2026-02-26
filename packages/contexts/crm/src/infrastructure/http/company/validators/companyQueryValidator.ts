import { z } from 'zod';
import type { ListCompaniesRequestDto, GetCompanyRequestDto } from '../dtos/CompanyQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListCompaniesSchema = z.object({
  query: z.string().trim().nullable().optional(),
  status: z.enum(['active', 'archived']).optional(),
  ownerId: z.string().trim().optional(),
  tags: z.array(z.string()).optional(),
  voivodeship: z.string().trim().optional(),
  limit: z.number().int().positive().max(100).optional(),
  offset: z.number().int().nonnegative().optional(),
});

const GetCompanySchema = z.object({
  companyId: z.string().trim().min(1),
});

export function validateListCompaniesInput(data: any): ListCompaniesRequestDto {
  return parseWithZod(ListCompaniesSchema, data);
}

export function validateGetCompanyInput(data: any): GetCompanyRequestDto {
  return parseWithZod(GetCompanySchema, data);
}
