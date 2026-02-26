import { describe, it, expect } from 'vitest';
import { CrmProduct } from '../domain/entities/CrmProduct';
import type { CostComponentProps } from '../domain/entities/CrmProduct';
import { TEST_PRODUCT_ID, makeCostComponent } from './fixtures';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createMinimalProduct(overrides?: Record<string, unknown>) {
  return CrmProduct.create({
    id: TEST_PRODUCT_ID,
    name: 'Monitoring Satelitarny Basic',
    shortName: 'Monitoring',
    description: 'Monitoring NDVI i analiza wegetacji',
    category: 'precision_service',
    pricingModel: 'per_hectare',
    basePrice: 100,
    priceUnit: 'ha',
    vatRate: 0.23,
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('CrmProduct', () => {
  // -----------------------------------------------------------------------
  // create()
  // -----------------------------------------------------------------------

  describe('create()', () => {
    it('sets defaults when created with minimal params', () => {
      const product = createMinimalProduct();

      expect(product.id).toBe(TEST_PRODUCT_ID);
      expect(product.name).toBe('Monitoring Satelitarny Basic');
      expect(product.shortName).toBe('Monitoring');
      expect(product.category).toBe('precision_service');
      expect(product.pricingModel).toBe('per_hectare');
      expect(product.basePrice).toBe(100);
      expect(product.priceUnit).toBe('ha');
      expect(product.vatRate).toBe(0.23);

      // defaults
      expect(product.isActive).toBe(true);
      expect(product.currency).toBe('PLN');
      expect(product.costComponents).toEqual([]);
      expect(product.tiers).toEqual([]);
      expect(product.marginPercent).toBeNull();
      expect(product.totalCostPerUnit).toBeNull();
    });

    it('auto-computes totalCostPerUnit and marginPercent when costComponents are provided', () => {
      const c1 = makeCostComponent({ name: 'Lab A', costPerUnit: 15 });
      const c2 = makeCostComponent({ name: 'Lab B', costPerUnit: 25 });
      const product = createMinimalProduct({ costComponents: [c1, c2] });

      expect(product.totalCostPerUnit).toBe(40);
      expect(product.marginPercent).toBe(60);
    });

    it('calculates marginPercent correctly (basePrice=100, totalCost=40 -> 60%)', () => {
      const comp = makeCostComponent({ costPerUnit: 40 });
      const product = createMinimalProduct({ costComponents: [comp] });

      expect(product.totalCostPerUnit).toBe(40);
      expect(product.marginPercent).toBe(60);
    });

    it('emits a crm.product.created domain event', () => {
      const product = createMinimalProduct();
      const events = product.domainEvents;

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.product.created',
        aggregateType: 'CrmProduct',
        productId: TEST_PRODUCT_ID,
        name: 'Monitoring Satelitarny Basic',
        category: 'precision_service',
      });
    });
  });

  // -----------------------------------------------------------------------
  // updateDetails()
  // -----------------------------------------------------------------------

  describe('updateDetails()', () => {
    it('changes name, shortName, category and emits event', () => {
      const product = createMinimalProduct();
      product.clearDomainEvents();

      product.updateDetails({
        name: 'Monitoring Pro',
        shortName: 'MonPro',
        category: 'consulting',
      });

      expect(product.name).toBe('Monitoring Pro');
      expect(product.shortName).toBe('MonPro');
      expect(product.category).toBe('consulting');

      const events = product.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.product.updated',
        productId: TEST_PRODUCT_ID,
      });
    });
  });

  // -----------------------------------------------------------------------
  // updatePricing()
  // -----------------------------------------------------------------------

  describe('updatePricing()', () => {
    it('changes basePrice, recalculates marginPercent, and emits event', () => {
      const comp = makeCostComponent({ costPerUnit: 40 });
      const product = createMinimalProduct({ costComponents: [comp] });
      product.clearDomainEvents();

      // margin was 60% (100 - 40 = 60). Now basePrice -> 200, margin -> (200-40)/200*100 = 80%
      product.updatePricing({ basePrice: 200 });

      expect(product.basePrice).toBe(200);
      expect(product.marginPercent).toBe(80);

      const events = product.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.product.pricing_updated',
        productId: TEST_PRODUCT_ID,
        basePrice: 200,
      });
    });
  });

  // -----------------------------------------------------------------------
  // addCostComponent()
  // -----------------------------------------------------------------------

  describe('addCostComponent()', () => {
    it('adds a component and recalculates totalCostPerUnit and marginPercent', () => {
      const product = createMinimalProduct();

      expect(product.totalCostPerUnit).toBeNull();
      expect(product.marginPercent).toBeNull();

      const comp: CostComponentProps = makeCostComponent({ costPerUnit: 30 });
      product.addCostComponent(comp);

      expect(product.costComponents).toHaveLength(1);
      expect(product.totalCostPerUnit).toBe(30);
      // margin: (100 - 30) / 100 * 100 = 70%
      expect(product.marginPercent).toBe(70);
    });
  });

  // -----------------------------------------------------------------------
  // removeCostComponent()
  // -----------------------------------------------------------------------

  describe('removeCostComponent()', () => {
    it('removes by name and recalculates', () => {
      const c1 = makeCostComponent({ name: 'Lab A', costPerUnit: 20 });
      const c2 = makeCostComponent({ name: 'Lab B', costPerUnit: 30 });
      const product = createMinimalProduct({ costComponents: [c1, c2] });

      expect(product.totalCostPerUnit).toBe(50);

      product.removeCostComponent('Lab A');

      expect(product.costComponents).toHaveLength(1);
      expect(product.costComponents[0].name).toBe('Lab B');
      expect(product.totalCostPerUnit).toBe(30);
      // margin: (100 - 30) / 100 * 100 = 70%
      expect(product.marginPercent).toBe(70);
    });

    it('sets totalCostPerUnit to null when all components are removed', () => {
      const comp = makeCostComponent();
      const product = createMinimalProduct({ costComponents: [comp] });

      product.removeCostComponent(comp.name);

      expect(product.costComponents).toHaveLength(0);
      expect(product.totalCostPerUnit).toBeNull();
      expect(product.marginPercent).toBeNull();
    });
  });

  // -----------------------------------------------------------------------
  // updateCostComponent()
  // -----------------------------------------------------------------------

  describe('updateCostComponent()', () => {
    it('updates a component in-place by name and recalculates', () => {
      const comp = makeCostComponent({ name: 'Lab A', costPerUnit: 20 });
      const product = createMinimalProduct({ costComponents: [comp] });

      expect(product.totalCostPerUnit).toBe(20);

      product.updateCostComponent('Lab A', { costPerUnit: 50 });

      expect(product.costComponents).toHaveLength(1);
      expect(product.costComponents[0].costPerUnit).toBe(50);
      expect(product.totalCostPerUnit).toBe(50);
      // margin: (100 - 50) / 100 * 100 = 50%
      expect(product.marginPercent).toBe(50);
    });
  });

  // -----------------------------------------------------------------------
  // deactivate() / activate()
  // -----------------------------------------------------------------------

  describe('deactivate()', () => {
    it('sets isActive to false and emits event', () => {
      const product = createMinimalProduct();
      product.clearDomainEvents();

      product.deactivate();

      expect(product.isActive).toBe(false);

      const events = product.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.product.deactivated',
        productId: TEST_PRODUCT_ID,
      });
    });
  });

  describe('activate()', () => {
    it('sets isActive to true and emits event', () => {
      const product = createMinimalProduct();
      product.deactivate();
      product.clearDomainEvents();

      product.activate();

      expect(product.isActive).toBe(true);

      const events = product.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        eventType: 'crm.product.activated',
        productId: TEST_PRODUCT_ID,
      });
    });
  });

  // -----------------------------------------------------------------------
  // reconstitute()
  // -----------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('restores entity from persisted props without emitting events', () => {
      const original = createMinimalProduct();
      const snapshot = {
        name: original.name,
        shortName: original.shortName,
        description: original.description,
        category: original.category,
        pricingModel: original.pricingModel,
        basePrice: original.basePrice,
        priceUnit: original.priceUnit,
        currency: original.currency,
        vatRate: original.vatRate,
        costComponents: original.costComponents,
        totalCostPerUnit: original.totalCostPerUnit,
        marginPercent: original.marginPercent,
        tiers: original.tiers,
        seasonalAvailability: original.seasonalAvailability,
        applicableCrops: original.applicableCrops,
        sku: original.sku,
        serviceType: original.serviceType,
        isPerHa: original.isPerHa,
        turnaroundDays: original.turnaroundDays,
        isActive: original.isActive,
        sortOrder: original.sortOrder,
        createdAt: original.createdAt,
        updatedAt: original.updatedAt,
      } as const;

      const restored = CrmProduct.reconstitute(TEST_PRODUCT_ID, snapshot);

      expect(restored.id).toBe(TEST_PRODUCT_ID);
      expect(restored.name).toBe(original.name);
      expect(restored.basePrice).toBe(original.basePrice);
      expect(restored.domainEvents).toHaveLength(0);
    });
  });
});
