import { z } from 'zod';
import type { DeleteCompanyRequestDto } from '../dtos/DeleteCompanyDto';
import { parseWithZod } from '../../validators/zodHelper';

const DeleteCompanySchema = z.object({
  companyId: z.string().trim().min(1),
});

export function validateDeleteCompanyInput(data: any): DeleteCompanyRequestDto {
  return parseWithZod(DeleteCompanySchema, data);
}
