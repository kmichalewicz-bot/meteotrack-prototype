import { z } from 'zod';
import type { CreateProductRequestDto } from '../dtos/CreateProductDto';
import { parseWithZod } from '../../validators/zodHelper';

const CostComponentSchema = z.object({
  type: z.enum(['lab', 'logistics', 'sampling', 'processing', 'partner', 'other']),
  name: z.string().trim().min(1).max(200),
  costPerUnit: z.number().nonnegative(),
  unit: z.string().trim().min(1).max(50),
  externalPartnerId: z.string().trim().nullable(),
  notes: z.string().trim().max(500).nullable(),
});

const PriceTierSchema = z.object({
  minHa: z.number().nonnegative(),
  maxHa: z.number().positive(),
  pricePerHa: z.number().positive(),
});

const CreateProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  shortName: z.string().trim().min(1).max(50),
  description: z.string().trim().max(2000),
  category: z.enum([
    'soil_analysis',
    'precision_service',
    'pathogen_analysis',
    'consulting',
    'logistics',
    'soil_supplement',
    'equipment',
    'bundle',
    'subscription',
  ]),
  serviceType: z
    .enum([
      'proby_glebowe',
      'proby_sadownicze',
      'proby_ogrodnicze',
      'pobor_prob',
      'integracja_jd',
      'skanowanie',
      'mapy_vra',
      'ndvi',
      'patogen',
      'doradztwo',
      'dojazd',
      'doplata_badanie',
      'inne',
    ])
    .nullable()
    .optional(),
  isPerHa: z.boolean().optional(),
  pricingModel: z.enum(['per_hectare', 'flat', 'per_unit', 'tiered', 'subscription']),
  basePrice: z.number().nonnegative(),
  priceUnit: z.string().trim().min(1).max(50),
  vatRate: z.number().min(0).max(100),
  costComponents: z.array(CostComponentSchema).optional(),
  tiers: z.array(PriceTierSchema).optional(),
  seasonalAvailability: z
    .array(z.enum(['spring', 'summer', 'autumn', 'winter', 'all_year']))
    .optional(),
  applicableCrops: z.array(z.string().trim().min(1)).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export function validateCreateProductInput(data: any): CreateProductRequestDto {
  return parseWithZod(CreateProductSchema, data);
}
