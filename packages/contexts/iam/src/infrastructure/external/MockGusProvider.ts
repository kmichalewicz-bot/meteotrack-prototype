import type { CompanyDataProvider, CompanyData } from '../../domain/ports/driven/CompanyDataProvider';
import type * as admin from 'firebase-admin';

const MOCK_COMPANIES: Record<string, CompanyData> = {
  '5261040828': {
    nip: '5261040828',
    name: 'AGRO-FARM Sp. z o.o.',
    shortName: 'AGRO-FARM',
    address: {
      street: 'ul. Polna 15',
      city: 'Warszawa',
      postalCode: '00-001',
      province: 'mazowieckie',
    },
    regon: '012345678',
    krs: '0000012345',
    startDate: '2010-03-15',
    type: 'sp. z o.o.',
    status: 'active',
  },
  '7792348141': {
    nip: '7792348141',
    name: 'Gospodarstwo Rolne Jan Kowalski',
    address: {
      street: 'ul. Wiejska 3',
      city: 'Poznan',
      postalCode: '60-001',
      province: 'wielkopolskie',
    },
    regon: '987654321',
    startDate: '2005-06-01',
    type: 'osoba fizyczna',
    status: 'active',
  },
  '6340128841': {
    nip: '6340128841',
    name: 'BIO-PLANTACJE S.A.',
    shortName: 'BIO-PLANT',
    address: {
      street: 'ul. Ogrodowa 42',
      city: 'Katowice',
      postalCode: '40-001',
      province: 'slaskie',
    },
    regon: '112233445',
    krs: '0000067890',
    startDate: '2015-01-10',
    type: 'S.A.',
    status: 'active',
  },
};

export class MockGusProvider implements CompanyDataProvider {
  constructor(
    private readonly db: admin.firestore.Firestore,
  ) {}

  async lookupByNip(nip: string): Promise<CompanyData | null> {
    const existingDoc = await this.db.collection('organizations').doc(nip).get();
    if (existingDoc.exists) {
      const data = existingDoc.data()!;
      return {
        nip: data.nip,
        name: data.name,
        shortName: data.short_name,
        address: {
          street: data.address_street,
          city: data.address_city,
          postalCode: data.address_postal_code,
          province: data.address_province,
        },
        regon: data.regon,
        krs: data.krs,
        startDate: data.start_date,
        type: data.type,
        status: data.status,
      };
    }

    const mockData = MOCK_COMPANIES[nip] ?? null;
    if (!mockData) {
      return null;
    }

    await this.db.collection('organizations').doc(nip).set({
      nip: mockData.nip,
      name: mockData.name,
      short_name: mockData.shortName ?? null,
      address_street: mockData.address.street,
      address_city: mockData.address.city,
      address_postal_code: mockData.address.postalCode,
      address_province: mockData.address.province,
      regon: mockData.regon ?? null,
      krs: mockData.krs ?? null,
      start_date: mockData.startDate ?? null,
      type: mockData.type,
      status: mockData.status,
      source: 'mock_gus',
      fetched_at: new Date().toISOString(),
    });

    return mockData;
  }
}
