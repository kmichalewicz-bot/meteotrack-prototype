import { describe, it, expect, beforeEach } from 'vitest';
import { useOfferWizardStore } from '../stores/offer-wizard-store';
import type { ZoneDraft, ZoneProductDraft } from '../stores/offer-wizard-store';

function makeProduct(key = 'p1'): ZoneProductDraft {
  return {
    key,
    productId: 'prod-1',
    productName: 'Test',
    serviceType: null,
    isPerHa: false,
    quantity: 1,
    unit: 'szt',
    unitPrice: 100,
    discountPercent: 0,
    vatRate: 23,
  };
}

function makeZone(name = 'Zone A'): ZoneDraft {
  return {
    zoneId: null,
    zoneName: name,
    zoneAreaHa: 10,
    products: [],
  };
}

describe('offer-wizard-store', () => {
  beforeEach(() => {
    useOfferWizardStore.getState().reset();
  });

  it('starts with initial state', () => {
    const state = useOfferWizardStore.getState();
    expect(state.step).toBe(0);
    expect(state.zones).toEqual([]);
    expect(state.discountType).toBe('none');
  });

  it('sets step', () => {
    useOfferWizardStore.getState().setStep(2);
    expect(useOfferWizardStore.getState().step).toBe(2);
  });

  it('adds and removes zones', () => {
    const store = useOfferWizardStore.getState();
    store.addZone(makeZone('A'));
    store.addZone(makeZone('B'));
    expect(useOfferWizardStore.getState().zones).toHaveLength(2);

    useOfferWizardStore.getState().removeZone('A');
    expect(useOfferWizardStore.getState().zones).toHaveLength(1);
    expect(useOfferWizardStore.getState().zones[0].zoneName).toBe('B');
  });

  it('adds product to zone', () => {
    useOfferWizardStore.getState().addZone(makeZone('A'));
    useOfferWizardStore.getState().addProductToZone('A', makeProduct('p1'));

    const zone = useOfferWizardStore.getState().zones[0];
    expect(zone.products).toHaveLength(1);
    expect(zone.products[0].productName).toBe('Test');
  });

  it('updates product in zone', () => {
    useOfferWizardStore.getState().addZone(makeZone('A'));
    useOfferWizardStore.getState().addProductToZone('A', makeProduct('p1'));
    useOfferWizardStore.getState().updateProductInZone('A', 'p1', { unitPrice: 250 });

    const zone = useOfferWizardStore.getState().zones[0];
    expect(zone.products[0].unitPrice).toBe(250);
  });

  it('removes product from zone', () => {
    useOfferWizardStore.getState().addZone(makeZone('A'));
    useOfferWizardStore.getState().addProductToZone('A', makeProduct('p1'));
    useOfferWizardStore.getState().addProductToZone('A', makeProduct('p2'));
    useOfferWizardStore.getState().removeProductFromZone('A', 'p1');

    const zone = useOfferWizardStore.getState().zones[0];
    expect(zone.products).toHaveLength(1);
    expect(zone.products[0].key).toBe('p2');
  });

  it('manages payment schedule', () => {
    const store = useOfferWizardStore.getState();
    store.addPaymentInstallment({ name: 'Rata 1', dueDate: '2026-03-01', amount: 500 });
    store.addPaymentInstallment({ name: 'Rata 2', dueDate: '2026-06-01', amount: 500 });

    expect(useOfferWizardStore.getState().paymentSchedule).toHaveLength(2);

    useOfferWizardStore.getState().removePaymentInstallment(0);
    expect(useOfferWizardStore.getState().paymentSchedule).toHaveLength(1);
    expect(useOfferWizardStore.getState().paymentSchedule[0].name).toBe('Rata 2');
  });

  it('resets to initial state', () => {
    const store = useOfferWizardStore.getState();
    store.setStep(2);
    store.setTitle('Test Offer');
    store.addZone(makeZone());
    store.reset();

    const state = useOfferWizardStore.getState();
    expect(state.step).toBe(0);
    expect(state.title).toBe('');
    expect(state.zones).toEqual([]);
  });
});
