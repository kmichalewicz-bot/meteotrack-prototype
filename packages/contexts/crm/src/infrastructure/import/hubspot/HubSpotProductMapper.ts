import type { CreateProductCommand } from '../../../application/commands/CreateProductHandler';
import type { HubSpotProduct } from './HubSpotClient';

/**
 * Maps a HubSpot Product to a CRM CreateProductCommand.
 */
export function mapHubSpotProduct(hs: HubSpotProduct): CreateProductCommand {
  const p = hs.properties;
  const price = p.price ? parseFloat(p.price) : 0;

  return {
    name: p.name || 'Unnamed Product',
    shortName: (p.name || 'Product').slice(0, 20),
    description: p.description || '',
    category: 'consulting',
    pricingModel: 'flat',
    basePrice: isNaN(price) ? 0 : price,
    priceUnit: 'PLN',
    vatRate: 23,
    costComponents: [],
    tiers: [],
    seasonalAvailability: [],
    applicableCrops: [],
    sortOrder: 0,
  };
}
