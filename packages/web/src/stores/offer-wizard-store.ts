'use client';

import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ZoneProductDraft {
  key: string;
  productId: string;
  productName: string;
  serviceType: string | null;
  isPerHa: boolean;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  vatRate: number;
}

export interface ZoneDraft {
  zoneId: string | null;
  zoneName: string;
  zoneAreaHa: number;
  products: ZoneProductDraft[];
}

export interface PaymentDraft {
  name: string;
  dueDate: string;
  amount: number;
}

// ---------------------------------------------------------------------------
// State + Actions
// ---------------------------------------------------------------------------

interface OfferWizardState {
  // Navigation
  step: number;
  // Step 1 — Client
  dealId: string | null;
  companyId: string;
  contactId: string;
  title: string;
  season: string;
  validUntil: string;
  paymentTerms: string;
  notes: string;
  // Step 2 — Zones & Products
  fieldId: string | null;
  zones: ZoneDraft[];
  // Step 3 — Financials
  paymentSchedule: PaymentDraft[];
  discountType: 'percentage' | 'fixed' | 'none';
  discountValue: number;
}

interface OfferWizardActions {
  // Navigation
  setStep: (step: number) => void;
  // Step 1
  setDealId: (id: string | null) => void;
  setCompanyId: (id: string) => void;
  setContactId: (id: string) => void;
  setTitle: (title: string) => void;
  setSeason: (season: string) => void;
  setValidUntil: (date: string) => void;
  setPaymentTerms: (terms: string) => void;
  setNotes: (notes: string) => void;
  // Step 2
  setFieldId: (id: string | null) => void;
  setZones: (zones: ZoneDraft[]) => void;
  addZone: (zone: ZoneDraft) => void;
  removeZone: (zoneName: string) => void;
  addProductToZone: (zoneName: string, product: ZoneProductDraft) => void;
  updateProductInZone: (zoneName: string, productKey: string, updates: Partial<ZoneProductDraft>) => void;
  removeProductFromZone: (zoneName: string, productKey: string) => void;
  // Step 3
  setDiscountType: (type: 'percentage' | 'fixed' | 'none') => void;
  setDiscountValue: (value: number) => void;
  setPaymentSchedule: (schedule: PaymentDraft[]) => void;
  addPaymentInstallment: (installment: PaymentDraft) => void;
  removePaymentInstallment: (index: number) => void;
  // Reset
  reset: () => void;
}

type OfferWizardStore = OfferWizardState & OfferWizardActions;

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

const now = new Date();
const validUntilDefault = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

const initialState: OfferWizardState = {
  step: 0,
  dealId: null,
  companyId: '',
  contactId: '',
  title: '',
  season: `${now.getFullYear()}/${now.getFullYear() + 1}`,
  validUntil: validUntilDefault.toISOString().slice(0, 10),
  paymentTerms: '14 dni',
  notes: '',
  fieldId: null,
  zones: [],
  paymentSchedule: [],
  discountType: 'none',
  discountValue: 0,
};

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useOfferWizardStore = create<OfferWizardStore>((set) => ({
  ...initialState,

  // Navigation
  setStep: (step) => set({ step }),

  // Step 1
  setDealId: (dealId) => set({ dealId }),
  setCompanyId: (companyId) => set({ companyId }),
  setContactId: (contactId) => set({ contactId }),
  setTitle: (title) => set({ title }),
  setSeason: (season) => set({ season }),
  setValidUntil: (validUntil) => set({ validUntil }),
  setPaymentTerms: (paymentTerms) => set({ paymentTerms }),
  setNotes: (notes) => set({ notes }),

  // Step 2
  setFieldId: (fieldId) => set({ fieldId }),
  setZones: (zones) => set({ zones }),

  addZone: (zone) =>
    set((state) => ({ zones: [...state.zones, zone] })),

  removeZone: (zoneName) =>
    set((state) => ({
      zones: state.zones.filter((z) => z.zoneName !== zoneName),
    })),

  addProductToZone: (zoneName, product) =>
    set((state) => ({
      zones: state.zones.map((z) =>
        z.zoneName === zoneName
          ? { ...z, products: [...z.products, product] }
          : z,
      ),
    })),

  updateProductInZone: (zoneName, productKey, updates) =>
    set((state) => ({
      zones: state.zones.map((z) =>
        z.zoneName === zoneName
          ? {
              ...z,
              products: z.products.map((p) =>
                p.key === productKey ? { ...p, ...updates } : p,
              ),
            }
          : z,
      ),
    })),

  removeProductFromZone: (zoneName, productKey) =>
    set((state) => ({
      zones: state.zones.map((z) =>
        z.zoneName === zoneName
          ? { ...z, products: z.products.filter((p) => p.key !== productKey) }
          : z,
      ),
    })),

  // Step 3
  setDiscountType: (discountType) => set({ discountType }),
  setDiscountValue: (discountValue) => set({ discountValue }),
  setPaymentSchedule: (paymentSchedule) => set({ paymentSchedule }),

  addPaymentInstallment: (installment) =>
    set((state) => ({
      paymentSchedule: [...state.paymentSchedule, installment],
    })),

  removePaymentInstallment: (index) =>
    set((state) => ({
      paymentSchedule: state.paymentSchedule.filter((_, i) => i !== index),
    })),

  // Reset
  reset: () => set(initialState),
}));
