import { z } from 'zod';
import type { UpdateProductRequestDto } from '../dtos/UpdateProductDto';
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

const UpdateProductSchema = z.object({
  productId: z.string().trim().min(1),
  // Basic details
  name: z.string().trim().min(1).max(200).optional(),
  shortName: z.string().trim().min(1).max(50).optional(),
  description: z.string().trim().max(2000).optional(),
  category: z
    .enum([
      'soil_analysis',
      'precision_service',
      'pathogen_analysis',
      'consulting',
      'logistics',
      'soil_supplement',
      'equipment',
      'bundle',
      'subscription',
    ])
    .optional(),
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
  seasonalAvailability: z
    .array(z.enum(['spring', 'summer', 'autumn', 'winter', 'all_year']))
    .optional(),
  applicableCrops: z.array(z.string().trim().min(1)).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  // Pricing
  pricingModel: z.enum(['per_hectare', 'flat', 'per_unit', 'tiered', 'subscription']).optional(),
  basePrice: z.number().nonnegative().optional(),
  priceUnit: z.string().trim().min(1).max(50).optional(),
  vatRate: z.number().min(0).max(100).optional(),
  tiers: z.array(PriceTierSchema).optional(),
  // Cost operations
  addCostComponent: CostComponentSchema.optional(),
  removeCostComponentName: z.string().trim().min(1).optional(),
  // Activation
  isActive: z.boolean().optional(),
});

export function validateUpdateProductInput(data: any): UpdateProductRequestDto {
  return parseWithZod(UpdateProductSchema, data);
}
