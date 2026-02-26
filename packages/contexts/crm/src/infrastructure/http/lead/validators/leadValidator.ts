import { z } from 'zod';
import type { CreateLeadRequestDto, UpdateLeadRequestDto, RejectLeadRequestDto, ConvertLeadRequestDto } from '../dtos/LeadDto';
import { parseWithZod } from '../../validators/zodHelper';

const CreateLeadSchema = z.object({
  phoneNumber: z.string().trim().min(1, 'phoneNumber is required').max(50),
  firstName: z.string().trim().max(100).optional().nullable(),
  lastName: z.string().trim().max(100).optional().nullable(),
  regionId: z.string().trim().max(100).optional().nullable(),
  estimatedHectares: z.number().min(0).optional().nullable(),
  estimatedCropTypes: z.array(z.string()).optional(),
  source: z.enum(['import', 'manual', 'referral', 'inbound', 'campaign']),
  assignedTo: z.string().trim().optional().nullable(),
  campaignId: z.string().trim().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  tags: z.array(z.string()).optional(),
});

export function validateCreateLeadInput(data: any): CreateLeadRequestDto {
  return parseWithZod(CreateLeadSchema, data);
}

const UpdateLeadSchema = z.object({
  leadId: z.string().trim().min(1, 'leadId is required'),
  firstName: z.string().trim().max(100).optional().nullable(),
  lastName: z.string().trim().max(100).optional().nullable(),
  regionId: z.string().trim().max(100).optional().nullable(),
  estimatedHectares: z.number().min(0).optional().nullable(),
  estimatedCropTypes: z.array(z.string()).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export function validateUpdateLeadInput(data: any): UpdateLeadRequestDto {
  return parseWithZod(UpdateLeadSchema, data);
}

const RejectLeadSchema = z.object({
  leadId: z.string().trim().min(1, 'leadId is required'),
  reason: z.string().trim().min(1, 'reason is required').max(1000),
});

export function validateRejectLeadInput(data: any): RejectLeadRequestDto {
  return parseWithZod(RejectLeadSchema, data);
}

const ConvertLeadSchema = z.object({
  leadId: z.string().trim().min(1, 'leadId is required'),
  contactRole: z.enum(['decision_maker', 'technical', 'billing', 'other']),
  preferredContactMethod: z.enum(['phone', 'email', 'sms', 'whatsapp']),
  email: z.string().email().optional().nullable(),
  companyName: z.string().trim().min(1, 'companyName is required').max(200),
  legalEntityType: z.enum(['sole_proprietor', 'sp_z_oo', 'spolka_cywilna', 'spoldzielnia', 'other']),
  address: z.object({
    street: z.string().trim().optional().nullable(),
    city: z.string().trim().min(1, 'city is required'),
    postalCode: z.string().trim().optional().nullable(),
    voivodeship: z.string().trim().optional().nullable(),
    powiat: z.string().trim().optional().nullable(),
    gmina: z.string().trim().optional().nullable(),
  }),
  totalHectares: z.number().min(0).optional().nullable(),
  mainCrops: z.array(z.string()).optional(),
  nip: z.string().trim().optional().nullable(),
});

export function validateConvertLeadInput(data: any): ConvertLeadRequestDto {
  return parseWithZod(ConvertLeadSchema, data);
}
