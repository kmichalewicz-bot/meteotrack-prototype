'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCrmCompanies, useCrmContacts, useCrmDeals, useCrmProducts } from '@/hooks/use-crm';
import { callCrmCreateQuote } from '@/lib/firebase-callable';
import { useOfferWizardStore } from '@/stores/offer-wizard-store';
import { computeGrandTotal } from '@/stores/offer-wizard-calculations';

import { WizardStepIndicator } from '@/components/crm/wizard/WizardStepIndicator';
import { Step1Client } from '@/components/crm/wizard/Step1Client';
import { Step2ZoneProducts } from '@/components/crm/wizard/Step2ZoneProducts';
import { Step3Review } from '@/components/crm/wizard/Step3Review';
import { CalculationSidebar } from '@/components/crm/wizard/CalculationSidebar';

interface Company { id: string; name: string; nip: string | null }
interface Contact { id: string; firstName: string; lastName: string; companyId: string | null }
interface Deal { id: string; name: string; companyId: string; contactId: string; season: string }
interface Product { id: string; name: string; shortName: string; basePrice: number; priceUnit: string; vatRate: number; category: string; serviceType?: string | null; isPerHa?: boolean }

export default function NewQuotePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const store = useOfferWizardStore();
  const { step, setStep, reset, zones, companyId, contactId, title, validUntil, discountType, discountValue, paymentSchedule } = store;

  // Reset store on unmount
  useEffect(() => {
    return () => { reset(); };
  }, [reset]);

  // Data fetching
  const { data: companiesData, loading: cLoading } = useCrmCompanies();
  const { data: contactsData } = useCrmContacts();
  const { data: dealsData } = useCrmDeals();
  const { data: productsData } = useCrmProducts();

  const companies = (companiesData.companies ?? []) as Company[];
  const contacts = (contactsData.contacts ?? []) as Contact[];
  const deals = (dealsData.deals ?? []) as Deal[];
  const products = (productsData.products ?? []) as Product[];

  async function handleSubmit() {
    if (!companyId || !contactId || !title || !validUntil || zones.length === 0) {
      setFormError('Wypelnij wszystkie wymagane pola i dodaj przynajmniej jedna strefe z produktami.');
      return;
    }
    setSubmitting(true);
    setFormError(null);

    try {
      const grand = computeGrandTotal(zones, discountType, discountValue);

      const fieldScopes = [{
        fieldId: null,
        fieldName: title,
        areaHa: zones.reduce((sum, z) => sum + z.zoneAreaHa, 0),
        zones: zones.map((zone, idx) => ({
          zoneId: zone.zoneId,
          zoneName: zone.zoneName,
          zoneAreaHa: zone.zoneAreaHa,
          zoneIndex: idx,
          soilType: null,
          products: zone.products.map((p) => ({
            productId: p.productId,
            productName: p.productName,
            serviceType: p.serviceType,
            isPerHa: p.isPerHa,
            quantity: p.isPerHa ? zone.zoneAreaHa : p.quantity,
            unit: p.unit,
            unitPrice: p.unitPrice,
            discountPercent: p.discountPercent,
            discountType: 'percentage' as const,
            discountValue: p.discountPercent,
            discountAmount: p.unitPrice * (p.isPerHa ? zone.zoneAreaHa : p.quantity) * (p.discountPercent / 100),
            vatRate: p.vatRate,
            lineNet: 0,
            lineVat: 0,
            lineGross: 0,
          })),
        })),
        subtotalNet: grand.subtotalNet,
        subtotalVat: grand.vat,
        subtotalGross: grand.gross,
      }];

      const schedule = paymentSchedule.length > 0
        ? paymentSchedule.map((p, idx) => ({ ...p, sortOrder: idx + 1 }))
        : undefined;

      const result = await callCrmCreateQuote({
        dealId: store.dealId || companyId,
        companyId,
        contactId,
        title,
        season: store.season,
        validUntil,
        paymentTerms: store.paymentTerms,
        notes: store.notes || null,
        templateId: 'default',
        fieldScopes,
        paymentSchedule: schedule,
        discountType: discountType !== 'none' ? discountType : undefined,
        discountValue: discountValue > 0 ? discountValue : undefined,
      });
      router.push(`/crm/quotes/${result.data.quoteId}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Blad tworzenia oferty');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/crm/quotes" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Oferty
        </Link>
        <h1 className="font-display text-2xl font-bold text-soil-900 mt-2">Nowa oferta</h1>
      </div>

      <WizardStepIndicator current={step} onStepClick={setStep} />

      {formError && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          {formError}
        </div>
      )}

      <div className={step >= 1 ? 'grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6' : ''}>
        <div>
          {step === 0 && (
            <Step1Client
              companies={companies}
              contacts={contacts}
              deals={deals}
              companiesLoading={cLoading}
              onNext={() => setStep(1)}
            />
          )}
          {step === 1 && (
            <Step2ZoneProducts
              products={products}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <Step3Review
              companies={companies}
              contacts={contacts}
              submitting={submitting}
              onBack={() => setStep(1)}
              onSubmit={handleSubmit}
            />
          )}
        </div>
        {step >= 1 && (
          <div className="hidden lg:block">
            <CalculationSidebar />
          </div>
        )}
      </div>
    </div>
  );
}
