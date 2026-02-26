'use client';

import { useState, useEffect } from 'react';
import { callLookupNip, callUpdateFarmBillingProfile } from '@/lib/firebase-callable';

interface BillingProfileData {
  type: 'company' | 'individual';
  nip?: string;
  companyName?: string;
  companyAddress?: string;
  firstName?: string;
  lastName?: string;
  address?: { street: string; postalCode: string; city: string };
  producerCode?: string | null;
}

interface FarmBillingFormProps {
  farmId: string;
  initialData: BillingProfileData | null;
}

export function FarmBillingForm({ farmId, initialData }: FarmBillingFormProps) {
  const [billingType, setBillingType] = useState<'company' | 'individual'>(initialData?.type ?? 'company');

  // Company fields
  const [nip, setNip] = useState(initialData?.nip ?? '');
  const [companyName, setCompanyName] = useState(initialData?.companyName ?? '');
  const [companyAddress, setCompanyAddress] = useState(initialData?.companyAddress ?? '');
  const [nipError, setNipError] = useState('');
  const [isLookingNip, setIsLookingNip] = useState(false);
  const [gusFound, setGusFound] = useState(!!initialData?.companyName);

  // Individual fields
  const [firstName, setFirstName] = useState(initialData?.firstName ?? '');
  const [lastName, setLastName] = useState(initialData?.lastName ?? '');
  const [street, setStreet] = useState(initialData?.address?.street ?? '');
  const [postalCode, setPostalCode] = useState(initialData?.address?.postalCode ?? '');
  const [city, setCity] = useState(initialData?.address?.city ?? '');

  // Common
  const [producerCode, setProducerCode] = useState(initialData?.producerCode ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setSaveSuccess(false);
    setSaveError('');
  }, [billingType, nip, companyName, firstName, lastName, street, postalCode, city, producerCode]);

  const validateNip = (value: string): boolean => {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 10) return false;
    const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    const sum = weights.reduce((acc, w, i) => acc + w * parseInt(digits[i], 10), 0);
    return sum % 11 === parseInt(digits[9], 10);
  };

  const handleNipLookup = async () => {
    const digits = nip.replace(/\D/g, '');
    if (!validateNip(digits)) {
      setNipError('Nieprawidlowy numer NIP');
      setGusFound(false);
      return;
    }
    setNipError('');
    setIsLookingNip(true);
    try {
      const result = await callLookupNip({ nip: digits });
      if (result.data.valid && result.data.company_data) {
        setCompanyName(result.data.company_data.nazwa);
        setCompanyAddress(result.data.company_data.adres);
        setGusFound(true);
      } else {
        setNipError(result.data.error ?? 'Nie znaleziono firmy');
        setGusFound(false);
      }
    } catch {
      setNipError('Nie udalo sie sprawdzic NIP. Sprobuj ponownie.');
      setGusFound(false);
    } finally {
      setIsLookingNip(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError('');
    setSaveSuccess(false);

    try {
      if (billingType === 'company') {
        await callUpdateFarmBillingProfile({
          farm_id: farmId,
          billing_type: 'company',
          nip: nip.replace(/\D/g, ''),
          company_name: companyName,
          company_address: companyAddress,
          producer_code: producerCode || null,
        });
      } else {
        await callUpdateFarmBillingProfile({
          farm_id: farmId,
          billing_type: 'individual',
          first_name: firstName,
          last_name: lastName,
          address: { street, postal_code: postalCode, city },
          producer_code: producerCode || null,
        });
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setSaveError(message || 'Nie udalo sie zapisac. Sprobuj ponownie.');
    } finally {
      setIsSaving(false);
    }
  };

  const isCompanyValid = billingType === 'company' && gusFound && companyName.trim();
  const isIndividualValid = billingType === 'individual' && firstName.trim() && lastName.trim() && street.trim() && /^\d{2}-\d{3}$/.test(postalCode) && city.trim();
  const canSave = billingType === 'company' ? isCompanyValid : isIndividualValid;

  return (
    <div className="flex flex-col gap-4 pt-3">
      {/* Billing type selector */}
      <div className="flex gap-2">
        {(['company', 'individual'] as const).map((type) => (
          <button
            key={type}
            onClick={() => setBillingType(type)}
            className={`flex-1 py-2.5 text-sm font-body font-medium rounded-lg border transition-all ${
              billingType === type
                ? 'border-field-600 bg-field-50 text-field-800'
                : 'border-soil-200 bg-white text-soil-500 hover:border-soil-300'
            }`}
          >
            {type === 'company' ? 'Firma' : 'Osoba fizyczna'}
          </button>
        ))}
      </div>

      {billingType === 'company' ? (
        <>
          <div>
            <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">NIP</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nip}
                onChange={(e) => { setNip(e.target.value.replace(/\D/g, '').slice(0, 10)); setNipError(''); setGusFound(false); }}
                placeholder="1234567890"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
                onKeyDown={(e) => e.key === 'Enter' && handleNipLookup()}
              />
              <button
                onClick={handleNipLookup}
                disabled={nip.replace(/\D/g, '').length !== 10 || isLookingNip}
                className="min-h-[44px] px-5 bg-soil-700 hover:bg-soil-800 text-white font-medium rounded-button transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-body text-sm"
              >
                {isLookingNip ? '...' : 'Sprawdz'}
              </button>
            </div>
            {nipError && <p className="text-red-600 text-sm mt-1 font-body">{nipError}</p>}
          </div>

          {gusFound && (
            <div className="p-3 rounded-card border border-field-200 bg-field-50">
              <p className="font-semibold text-soil-900 text-sm font-body">{companyName}</p>
              <p className="text-soil-500 text-xs mt-1 font-body">{companyAddress}</p>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Imie</label>
              <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Jan"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
            </div>
            <div>
              <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Nazwisko</label>
              <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Kowalski"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Ulica i numer</label>
            <input type="text" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="ul. Polna 5"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
          </div>
          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Kod pocztowy</label>
              <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="00-001"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
            </div>
            <div className="col-span-3">
              <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Miejscowosc</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Warszawa"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body" />
            </div>
          </div>
        </>
      )}

      {/* Producer code - common for both */}
      <div>
        <label className="block text-sm font-medium text-soil-600 mb-1.5 font-body">Kod producenta <span className="text-soil-400">(opcjonalny)</span></label>
        <input
          type="text"
          value={producerCode}
          onChange={(e) => setProducerCode(e.target.value.replace(/\D/g, '').slice(0, 9))}
          placeholder="123456789"
          className="w-full min-h-[44px] px-4 py-2.5 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-mono"
        />
        {producerCode && producerCode.length !== 9 && (
          <p className="text-harvest-600 text-xs mt-1 font-body">Kod producenta musi miec 9 cyfr</p>
        )}
      </div>

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={!canSave || isSaving || (producerCode !== '' && producerCode.length !== 9)}
        className="w-full min-h-[44px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body text-sm"
      >
        {isSaving ? 'Zapisywanie...' : 'Zapisz dane rozliczeniowe'}
      </button>
      {saveSuccess && <p className="text-field-700 text-sm font-body">Zapisano pomyslnie</p>}
      {saveError && <p className="text-red-600 text-sm font-body">{saveError}</p>}
    </div>
  );
}
