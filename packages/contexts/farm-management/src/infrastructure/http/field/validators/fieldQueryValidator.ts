/**
 * Runtime validators for field query operations using Zod
 */

import { z } from 'zod';
import type {
  ListFieldsRequestDto,
  GetFieldDetailRequestDto,
  DeleteFieldRequestDto,
} from '../dtos/FieldQueryDto';
import { parseWithZod } from './zodHelper';

const ListFieldsSchema = z.object({
  farmId: z.string().trim().min(1, 'farmId is required and cannot be empty'),
});

const GetFieldDetailSchema = z.object({
  fieldId: z.string().trim().min(1, 'fieldId is required and cannot be empty'),
});

const DeleteFieldSchema = z.object({
  fieldId: z.string().trim().min(1, 'fieldId is required and cannot be empty'),
});

export function validateListFieldsInput(data: any): ListFieldsRequestDto {
  return parseWithZod(ListFieldsSchema, data);
}

export function validateGetFieldDetailInput(
  data: any,
): GetFieldDetailRequestDto {
  return parseWithZod(GetFieldDetailSchema, data);
}

export function validateDeleteFieldInput(data: any): DeleteFieldRequestDto {
  return parseWithZod(DeleteFieldSchema, data);
}
