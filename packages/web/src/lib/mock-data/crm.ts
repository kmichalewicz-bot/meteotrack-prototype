// ---------------------------------------------------------------------------
// CRM Mock Data — Polish sample data for local development
// ---------------------------------------------------------------------------

const now = Math.floor(Date.now() / 1000);
const day = 86400;

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

export const mockPipeline = {
  id: 'pipe-1',
  name: 'Nowa sprzedaz',
  isDefault: true,
  isActive: true,
  stages: [
    { id: 'stg-1', name: 'Lead', probability: 5, rottingDays: 14, color: '#94A3B8', sortOrder: 1, type: 'open' },
    { id: 'stg-2', name: 'Kontakt nawiazany', probability: 15, rottingDays: 10, color: '#60A5FA', sortOrder: 2, type: 'open' },
    { id: 'stg-3', name: 'Analiza potrzeb', probability: 30, rottingDays: 21, color: '#A78BFA', sortOrder: 3, type: 'open' },
    { id: 'stg-4', name: 'Oferta wyslana', probability: 50, rottingDays: 14, color: '#FBBF24', sortOrder: 4, type: 'open' },
    { id: 'stg-5', name: 'Negocjacje', probability: 70, rottingDays: 21, color: '#F97316', sortOrder: 5, type: 'open' },
    { id: 'stg-6', name: 'Wygrana', probability: 100, rottingDays: null, color: '#22C55E', sortOrder: 6, type: 'won' },
    { id: 'stg-7', name: 'Przegrana', probability: 0, rottingDays: null, color: '#EF4444', sortOrder: 7, type: 'lost' },
    { id: 'stg-8', name: 'Sezonowe wstrzymanie', probability: 0, rottingDays: null, color: '#CBD5E1', sortOrder: 8, type: 'hold' },
  ],
  createdAt: { seconds: now - 90 * day },
  updatedAt: { seconds: now - 30 * day },
};

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export const mockCompanies = [
  {
    id: 'comp-1', name: 'Agro-Kowalski Sp. z o.o.', nip: '7891234560',
    legalEntityType: 'sp_z_oo',
    address: { street: 'ul. Polna 12', city: 'Kalisz', postalCode: '62-800', voivodeship: 'wielkopolskie', powiat: 'kaliski', gmina: 'Kalisz' },
    totalHectares: 480, mainCrops: ['pszenica', 'rzepak', 'kukurydza'], farmCount: 3,
    website: null, notes: 'Duzy klient, rozbudowane gospodarstwo', tags: ['VIP', 'wielkoobszarowy'],
    ownerId: 'user-1', meteotrackAccountId: null, status: 'active',
    createdAt: { seconds: now - 60 * day }, updatedAt: { seconds: now - 2 * day },
  },
  {
    id: 'comp-2', name: 'Gospodarstwo Rolne Nowak', nip: '6541237890',
    legalEntityType: 'sole_proprietor',
    address: { street: 'Wies Nowa 45', city: 'Ostrów Wielkopolski', postalCode: '63-400', voivodeship: 'wielkopolskie', powiat: 'ostrowski', gmina: 'Ostrow' },
    totalHectares: 180, mainCrops: ['pszenica', 'jeczmien'], farmCount: 1,
    website: null, notes: null, tags: ['sredni'],
    ownerId: 'user-1', meteotrackAccountId: null, status: 'active',
    createdAt: { seconds: now - 45 * day }, updatedAt: { seconds: now - 5 * day },
  },
  {
    id: 'comp-3', name: 'Rolnicza Spoldzielnia Produkcyjna Zlotniki', nip: '3217896540',
    legalEntityType: 'spoldzielnia',
    address: { street: 'ul. Rolnicza 1', city: 'Zlotniki Kujawskie', postalCode: '88-180', voivodeship: 'kujawsko-pomorskie', powiat: 'inowroclawski', gmina: 'Zlotniki' },
    totalHectares: 850, mainCrops: ['pszenica', 'rzepak', 'burak cukrowy'], farmCount: 5,
    website: 'https://rsp-zlotniki.pl', notes: 'Zainteresowani monitoringiem satelitarnym', tags: ['spoldzielnia', 'wielkoobszarowy'],
    ownerId: 'user-2', meteotrackAccountId: null, status: 'active',
    createdAt: { seconds: now - 30 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'comp-4', name: 'Zielone Pola Jan Wisniewski', nip: null,
    legalEntityType: 'sole_proprietor',
    address: { street: null, city: 'Konin', postalCode: '62-500', voivodeship: 'wielkopolskie', powiat: 'koninski', gmina: 'Konin' },
    totalHectares: 65, mainCrops: ['kukurydza'], farmCount: 1,
    website: null, notes: 'Prospekt — jeszcze nie przekonany', tags: ['maly'],
    ownerId: 'user-1', meteotrackAccountId: null, status: 'lead',
    createdAt: { seconds: now - 10 * day }, updatedAt: { seconds: now - 10 * day },
  },
  {
    id: 'comp-5', name: 'Agropartner Wielkopolska Sp. c.', nip: '5559876543',
    legalEntityType: 'spolka_cywilna',
    address: { street: 'ul. Lesna 8', city: 'Jarocin', postalCode: '63-200', voivodeship: 'wielkopolskie', powiat: 'jarociński', gmina: 'Jarocin' },
    totalHectares: 320, mainCrops: ['pszenica', 'rzepak', 'groch'], farmCount: 2,
    website: null, notes: null, tags: [],
    ownerId: 'user-2', meteotrackAccountId: null, status: 'active',
    createdAt: { seconds: now - 20 * day }, updatedAt: { seconds: now - 3 * day },
  },
];

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export const mockContacts = [
  {
    id: 'cnt-1', firstName: 'Jan', lastName: 'Kowalski',
    email: 'j.kowalski@agro-kowalski.pl', phone: '+48 601 234 567',
    position: 'Wlasciciel', contactRole: 'decision_maker',
    preferredContactMethod: 'phone',
    companyId: 'comp-1', companyName: 'Agro-Kowalski Sp. z o.o.',
    notes: 'Preferuje kontakt telefoniczny, rano do 10:00',
    tags: ['VIP'], ownerId: 'user-1', status: 'active',
    createdAt: { seconds: now - 60 * day }, updatedAt: { seconds: now - 2 * day },
  },
  {
    id: 'cnt-2', firstName: 'Anna', lastName: 'Kowalska',
    email: 'a.kowalska@agro-kowalski.pl', phone: '+48 602 345 678',
    position: 'Ksiegowa', contactRole: 'billing',
    preferredContactMethod: 'email',
    companyId: 'comp-1', companyName: 'Agro-Kowalski Sp. z o.o.',
    notes: null, tags: [], ownerId: 'user-1', status: 'active',
    createdAt: { seconds: now - 55 * day }, updatedAt: { seconds: now - 10 * day },
  },
  {
    id: 'cnt-3', firstName: 'Piotr', lastName: 'Nowak',
    email: 'piotr.nowak@gmail.com', phone: '+48 510 876 543',
    position: 'Wlasciciel', contactRole: 'decision_maker',
    preferredContactMethod: 'phone',
    companyId: 'comp-2', companyName: 'Gospodarstwo Rolne Nowak',
    notes: 'Mlody rolnik, otwarty na nowe technologie',
    tags: ['mlody-rolnik'], ownerId: 'user-1', status: 'active',
    createdAt: { seconds: now - 45 * day }, updatedAt: { seconds: now - 5 * day },
  },
  {
    id: 'cnt-4', firstName: 'Marek', lastName: 'Zielinski',
    email: 'm.zielinski@rsp-zlotniki.pl', phone: '+48 512 111 222',
    position: 'Prezes', contactRole: 'decision_maker',
    preferredContactMethod: 'email',
    companyId: 'comp-3', companyName: 'Rolnicza Spoldzielnia Produkcyjna Zlotniki',
    notes: 'Zainteresowany pakietem Premium', tags: [],
    ownerId: 'user-2', status: 'active',
    createdAt: { seconds: now - 30 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'cnt-5', firstName: 'Tomasz', lastName: 'Wisniewski',
    email: null, phone: '+48 600 999 888',
    position: 'Wlasciciel', contactRole: 'decision_maker',
    preferredContactMethod: 'phone',
    companyId: 'comp-4', companyName: 'Zielone Pola Jan Wisniewski',
    notes: null, tags: [], ownerId: 'user-1', status: 'active',
    createdAt: { seconds: now - 10 * day }, updatedAt: { seconds: now - 10 * day },
  },
  {
    id: 'cnt-6', firstName: 'Katarzyna', lastName: 'Lewandowska',
    email: 'k.lewandowska@agropartner.pl', phone: '+48 505 666 777',
    position: 'Agronom', contactRole: 'technical',
    preferredContactMethod: 'email',
    companyId: 'comp-5', companyName: 'Agropartner Wielkopolska Sp. c.',
    notes: 'Technicznie zorientowana, dobry kontakt ws. szczegolów produktu', tags: [],
    ownerId: 'user-2', status: 'active',
    createdAt: { seconds: now - 20 * day }, updatedAt: { seconds: now - 3 * day },
  },
];

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export const mockProducts = [
  {
    id: 'prod-1', name: 'Monitoring Satelitarny Basic', shortName: 'Sat Basic',
    description: 'Podstawowy monitoring satelitarny pol uprawnych z mapami NDVI',
    category: 'monitoring', pricingModel: 'per_hectare',
    basePrice: 35.00, priceUnit: 'PLN/ha', currency: 'PLN', vatRate: 23,
    costComponents: [{ type: 'processing', name: 'Przetwarzanie satelitarne', costPerUnit: 12, unit: 'ha', externalPartnerId: null, notes: null }],
    totalCostPerUnit: 12.00, marginPercent: 65.7,
    tiers: [
      { minHa: 0, maxHa: 100, pricePerHa: 35 },
      { minHa: 100, maxHa: 500, pricePerHa: 30 },
      { minHa: 500, maxHa: 10000, pricePerHa: 25 },
    ],
    seasonalAvailability: ['all_year'], applicableCrops: [],
    isActive: true, sortOrder: 1,
    createdAt: { seconds: now - 90 * day }, updatedAt: { seconds: now - 30 * day },
  },
  {
    id: 'prod-2', name: 'Monitoring Satelitarny Premium', shortName: 'Sat Premium',
    description: 'Zaawansowany monitoring z raportami tygodniowymi i alertami',
    category: 'monitoring', pricingModel: 'per_hectare',
    basePrice: 65.00, priceUnit: 'PLN/ha', currency: 'PLN', vatRate: 23,
    costComponents: [
      { type: 'processing', name: 'Przetwarzanie satelitarne', costPerUnit: 12, unit: 'ha', externalPartnerId: null, notes: null },
      { type: 'partner', name: 'Raporty eksperckie', costPerUnit: 15, unit: 'ha', externalPartnerId: null, notes: null },
    ],
    totalCostPerUnit: 27.00, marginPercent: 58.5,
    tiers: [
      { minHa: 0, maxHa: 200, pricePerHa: 65 },
      { minHa: 200, maxHa: 1000, pricePerHa: 55 },
    ],
    seasonalAvailability: ['all_year'], applicableCrops: [],
    isActive: true, sortOrder: 2,
    createdAt: { seconds: now - 90 * day }, updatedAt: { seconds: now - 15 * day },
  },
  {
    id: 'prod-3', name: 'Analiza Glebowa Podstawowa', shortName: 'Gleba Basic',
    description: 'Analiza pH, NPK, materia organiczna — 1 probka na 4ha',
    category: 'lab_service', pricingModel: 'per_unit',
    basePrice: 120.00, priceUnit: 'PLN/probka', currency: 'PLN', vatRate: 23,
    costComponents: [
      { type: 'lab', name: 'Laboratorium IUNG Pulawy', costPerUnit: 55, unit: 'probka', externalPartnerId: null, notes: null },
      { type: 'sampling', name: 'Pobieranie probek', costPerUnit: 20, unit: 'probka', externalPartnerId: null, notes: null },
      { type: 'logistics', name: 'Transport probek', costPerUnit: 8, unit: 'probka', externalPartnerId: null, notes: null },
    ],
    totalCostPerUnit: 83.00, marginPercent: 30.8,
    tiers: [], seasonalAvailability: ['spring', 'autumn'], applicableCrops: [],
    isActive: true, sortOrder: 3,
    createdAt: { seconds: now - 90 * day }, updatedAt: { seconds: now - 7 * day },
  },
  {
    id: 'prod-4', name: 'Doradztwo Nawozowe', shortName: 'Doradztwo',
    description: 'Kompleksowy plan nawozowy na sezon z wizyta w terenie',
    category: 'advisory', pricingModel: 'flat',
    basePrice: 2500.00, priceUnit: 'PLN/gospodarstwo', currency: 'PLN', vatRate: 23,
    costComponents: [
      { type: 'partner', name: 'Konsultant agronomiczny', costPerUnit: 1200, unit: 'wizyta', externalPartnerId: null, notes: null },
    ],
    totalCostPerUnit: 1200.00, marginPercent: 52.0,
    tiers: [], seasonalAvailability: ['autumn', 'winter', 'spring'], applicableCrops: [],
    isActive: true, sortOrder: 4,
    createdAt: { seconds: now - 60 * day }, updatedAt: { seconds: now - 20 * day },
  },
  {
    id: 'prod-5', name: 'Pakiet Agro360', shortName: 'Agro360',
    description: 'Monitoring Premium + Analiza Glebowa + Doradztwo — pakiet roczny',
    category: 'bundle', pricingModel: 'per_hectare',
    basePrice: 95.00, priceUnit: 'PLN/ha', currency: 'PLN', vatRate: 23,
    costComponents: [
      { type: 'processing', name: 'Monitoring satelitarny', costPerUnit: 12, unit: 'ha', externalPartnerId: null, notes: null },
      { type: 'partner', name: 'Raporty eksperckie', costPerUnit: 15, unit: 'ha', externalPartnerId: null, notes: null },
      { type: 'lab', name: 'Analiza glebowa', costPerUnit: 10, unit: 'ha', externalPartnerId: null, notes: null },
    ],
    totalCostPerUnit: 37.00, marginPercent: 61.1,
    tiers: [
      { minHa: 0, maxHa: 200, pricePerHa: 95 },
      { minHa: 200, maxHa: 1000, pricePerHa: 80 },
    ],
    seasonalAvailability: ['all_year'], applicableCrops: [],
    isActive: true, sortOrder: 5,
    createdAt: { seconds: now - 45 * day }, updatedAt: { seconds: now - 5 * day },
  },
  {
    id: 'prod-6', name: 'Stacja Meteo IoT', shortName: 'Meteo IoT',
    description: 'Stacja pogodowa z czujnikami wilgotnosci gleby — abonament',
    category: 'subscription', pricingModel: 'subscription',
    basePrice: 350.00, priceUnit: 'PLN/miesiac', currency: 'PLN', vatRate: 23,
    costComponents: [
      { type: 'other', name: 'Hosting danych + SIM', costPerUnit: 45, unit: 'miesiac', externalPartnerId: null, notes: null },
    ],
    totalCostPerUnit: 45.00, marginPercent: 87.1,
    tiers: [], seasonalAvailability: ['all_year'], applicableCrops: [],
    isActive: true, sortOrder: 6,
    createdAt: { seconds: now - 30 * day }, updatedAt: { seconds: now - 10 * day },
  },
];

// ---------------------------------------------------------------------------
// Deals
// ---------------------------------------------------------------------------

export const mockDeals = [
  {
    id: 'deal-1', name: 'Agro360 — Kowalski 2025/2026',
    companyId: 'comp-1', companyName: 'Agro-Kowalski Sp. z o.o.',
    contactId: 'cnt-1', contactName: 'Jan Kowalski',
    pipelineId: 'pipe-1', stageId: 'stg-5', stageName: 'Negocjacje', stageProbability: 70,
    value: 45600, currency: 'PLN', season: '2025/2026',
    expectedCloseDate: { seconds: now + 14 * day },
    stageEnteredAt: { seconds: now - 5 * day },
    lineItems: [
      { id: 'li-1', productId: 'prod-5', productName: 'Pakiet Agro360', farmName: 'Pole Polnocne', quantity: 280, quantityUnit: 'ha', unitPrice: 80, unitCost: 37, discountPercent: 0, totalNet: 22400, totalCost: 10360, marginNet: 12040, sortOrder: 1 },
      { id: 'li-2', productId: 'prod-5', productName: 'Pakiet Agro360', farmName: 'Pole Poludniowe', quantity: 200, quantityUnit: 'ha', unitPrice: 80, unitCost: 37, discountPercent: 0, totalNet: 16000, totalCost: 7400, marginNet: 8600, sortOrder: 2 },
      { id: 'li-3', productId: 'prod-4', productName: 'Doradztwo Nawozowe', farmName: null, quantity: 3, quantityUnit: 'szt', unitPrice: 2400, unitCost: 1200, discountPercent: 0, totalNet: 7200, totalCost: 3600, marginNet: 3600, sortOrder: 3 },
    ],
    ownerId: 'user-1', lostReason: null, notes: 'Negocjujemy rabat 5% na Agro360',
    tags: ['priorytet'], status: 'open' as const,
    createdAt: { seconds: now - 40 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'deal-2', name: 'Monitoring Sat — Nowak',
    companyId: 'comp-2', companyName: 'Gospodarstwo Rolne Nowak',
    contactId: 'cnt-3', contactName: 'Piotr Nowak',
    pipelineId: 'pipe-1', stageId: 'stg-4', stageName: 'Oferta wyslana', stageProbability: 50,
    value: 5400, currency: 'PLN', season: '2025/2026',
    expectedCloseDate: { seconds: now + 21 * day },
    stageEnteredAt: { seconds: now - 8 * day },
    lineItems: [
      { id: 'li-4', productId: 'prod-1', productName: 'Monitoring Satelitarny Basic', farmName: null, quantity: 180, quantityUnit: 'ha', unitPrice: 30, unitCost: 12, discountPercent: 0, totalNet: 5400, totalCost: 2160, marginNet: 3240, sortOrder: 1 },
    ],
    ownerId: 'user-1', lostReason: null, notes: null,
    tags: [], status: 'open' as const,
    createdAt: { seconds: now - 25 * day }, updatedAt: { seconds: now - 3 * day },
  },
  {
    id: 'deal-3', name: 'Premium + Meteo — RSP Zlotniki',
    companyId: 'comp-3', companyName: 'Rolnicza Spoldzielnia Produkcyjna Zlotniki',
    contactId: 'cnt-4', contactName: 'Marek Zielinski',
    pipelineId: 'pipe-1', stageId: 'stg-3', stageName: 'Analiza potrzeb', stageProbability: 30,
    value: 96250, currency: 'PLN', season: '2025/2026',
    expectedCloseDate: { seconds: now + 45 * day },
    stageEnteredAt: { seconds: now - 12 * day },
    lineItems: [
      { id: 'li-5', productId: 'prod-2', productName: 'Monitoring Satelitarny Premium', farmName: null, quantity: 850, quantityUnit: 'ha', unitPrice: 55, unitCost: 27, discountPercent: 0, totalNet: 46750, totalCost: 22950, marginNet: 23800, sortOrder: 1 },
      { id: 'li-6', productId: 'prod-3', productName: 'Analiza Glebowa Podstawowa', farmName: null, quantity: 213, quantityUnit: 'probka', unitPrice: 120, unitCost: 83, discountPercent: 0, totalNet: 25560, totalCost: 17679, marginNet: 7881, sortOrder: 2 },
      { id: 'li-7', productId: 'prod-6', productName: 'Stacja Meteo IoT', farmName: null, quantity: 5, quantityUnit: 'szt', unitPrice: 4200, unitCost: 540, discountPercent: 10, totalNet: 18900, totalCost: 2700, marginNet: 16200, sortOrder: 3 },
    ],
    ownerId: 'user-2', lostReason: null, notes: 'Duzej skali wdrozenie — moze byc case study',
    tags: ['duzy-deal'], status: 'open' as const,
    createdAt: { seconds: now - 18 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'deal-4', name: 'Sat Basic — Wisniewski',
    companyId: 'comp-4', companyName: 'Zielone Pola Jan Wisniewski',
    contactId: 'cnt-5', contactName: 'Tomasz Wisniewski',
    pipelineId: 'pipe-1', stageId: 'stg-2', stageName: 'Kontakt nawiazany', stageProbability: 15,
    value: 2275, currency: 'PLN', season: '2025/2026',
    expectedCloseDate: null,
    stageEnteredAt: { seconds: now - 3 * day },
    lineItems: [
      { id: 'li-8', productId: 'prod-1', productName: 'Monitoring Satelitarny Basic', farmName: null, quantity: 65, quantityUnit: 'ha', unitPrice: 35, unitCost: 12, discountPercent: 0, totalNet: 2275, totalCost: 780, marginNet: 1495, sortOrder: 1 },
    ],
    ownerId: 'user-1', lostReason: null, notes: null,
    tags: [], status: 'open' as const,
    createdAt: { seconds: now - 8 * day }, updatedAt: { seconds: now - 3 * day },
  },
  {
    id: 'deal-5', name: 'Agro360 — Agropartner',
    companyId: 'comp-5', companyName: 'Agropartner Wielkopolska Sp. c.',
    contactId: 'cnt-6', contactName: 'Katarzyna Lewandowska',
    pipelineId: 'pipe-1', stageId: 'stg-1', stageName: 'Lead', stageProbability: 5,
    value: 25600, currency: 'PLN', season: '2025/2026',
    expectedCloseDate: null,
    stageEnteredAt: { seconds: now - 2 * day },
    lineItems: [
      { id: 'li-9', productId: 'prod-5', productName: 'Pakiet Agro360', farmName: null, quantity: 320, quantityUnit: 'ha', unitPrice: 80, unitCost: 37, discountPercent: 0, totalNet: 25600, totalCost: 11840, marginNet: 13760, sortOrder: 1 },
    ],
    ownerId: 'user-2', lostReason: null, notes: null,
    tags: [], status: 'open' as const,
    createdAt: { seconds: now - 5 * day }, updatedAt: { seconds: now - 2 * day },
  },
  {
    id: 'deal-6', name: 'Doradztwo — Kowalski wiosna',
    companyId: 'comp-1', companyName: 'Agro-Kowalski Sp. z o.o.',
    contactId: 'cnt-1', contactName: 'Jan Kowalski',
    pipelineId: 'pipe-1', stageId: 'stg-6', stageName: 'Wygrana', stageProbability: 100,
    value: 7200, currency: 'PLN', season: '2024/2025',
    expectedCloseDate: { seconds: now - 30 * day },
    stageEnteredAt: { seconds: now - 35 * day },
    lineItems: [
      { id: 'li-10', productId: 'prod-4', productName: 'Doradztwo Nawozowe', farmName: null, quantity: 3, quantityUnit: 'szt', unitPrice: 2400, unitCost: 1200, discountPercent: 0, totalNet: 7200, totalCost: 3600, marginNet: 3600, sortOrder: 1 },
    ],
    ownerId: 'user-1', lostReason: null, notes: 'Zrealizowane — klient zadowolony',
    tags: [], status: 'won' as const,
    createdAt: { seconds: now - 90 * day }, updatedAt: { seconds: now - 35 * day },
  },
  {
    id: 'deal-7', name: 'Analiza gleby — utracona',
    companyId: 'comp-4', companyName: 'Zielone Pola Jan Wisniewski',
    contactId: 'cnt-5', contactName: 'Tomasz Wisniewski',
    pipelineId: 'pipe-1', stageId: 'stg-7', stageName: 'Przegrana', stageProbability: 0,
    value: 1920, currency: 'PLN', season: '2024/2025',
    expectedCloseDate: null,
    stageEnteredAt: { seconds: now - 50 * day },
    lineItems: [
      { id: 'li-11', productId: 'prod-3', productName: 'Analiza Glebowa Podstawowa', farmName: null, quantity: 16, quantityUnit: 'probka', unitPrice: 120, unitCost: 83, discountPercent: 0, totalNet: 1920, totalCost: 1328, marginNet: 592, sortOrder: 1 },
    ],
    ownerId: 'user-1', lostReason: 'Za drogo — wybrali innego dostawce',
    notes: null, tags: [], status: 'lost' as const,
    createdAt: { seconds: now - 70 * day }, updatedAt: { seconds: now - 50 * day },
  },
];

// ---------------------------------------------------------------------------
// Quotes
// ---------------------------------------------------------------------------

export const mockQuotes = [
  {
    id: 'qt-1', quoteNumber: 'MET-2026-0001', version: 1,
    dealId: 'deal-1', companyId: 'comp-1', contactId: 'cnt-1',
    companyName: 'Agro-Kowalski Sp. z o.o.', contactName: 'Jan Kowalski', companyNip: '7891234560',
    ownerId: 'user-1', title: 'Oferta Agro360 — sezon 2025/2026',
    season: '2025/2026',
    lineItems: [
      { id: 'qli-1', productId: 'prod-5', productName: 'Pakiet Agro360', description: 'Monitoring Premium + Analiza + Doradztwo', farmName: 'Pole Polnocne', quantity: 280, quantityUnit: 'ha', unitPriceNet: 80, unitCost: 37, discountPercent: 5, discountAmount: 1120, totalNet: 21280, totalCost: 10360, marginNet: 10920, vatRate: 23, vatAmount: 4894.40, totalGross: 26174.40, sortOrder: 1 },
      { id: 'qli-2', productId: 'prod-5', productName: 'Pakiet Agro360', description: 'Monitoring Premium + Analiza + Doradztwo', farmName: 'Pole Poludniowe', quantity: 200, quantityUnit: 'ha', unitPriceNet: 80, unitCost: 37, discountPercent: 5, discountAmount: 800, totalNet: 15200, totalCost: 7400, marginNet: 7800, vatRate: 23, vatAmount: 3496, totalGross: 18696, sortOrder: 2 },
      { id: 'qli-3', productId: 'prod-4', productName: 'Doradztwo Nawozowe', description: 'Plan nawozowy + wizyta eksperta', farmName: null, quantity: 3, quantityUnit: 'szt', unitPriceNet: 2400, unitCost: 1200, discountPercent: 0, discountAmount: 0, totalNet: 7200, totalCost: 3600, marginNet: 3600, vatRate: 23, vatAmount: 1656, totalGross: 8856, sortOrder: 3 },
    ],
    subtotalNet: 45600, discountType: 'percentage', discountValue: 5, discountAmount: 1920,
    totalNet: 43680, vatAmount: 10046.40, totalGross: 53726.40,
    validUntil: { seconds: now + 30 * day }, paymentTerms: '14 dni',
    notes: 'Oferta obejmuje pelny sezon 2025/2026. Rabat 5% na pakiet Agro360.',
    status: 'sent',
    sentAt: { seconds: now - 3 * day }, viewedAt: null, acceptedAt: null, rejectedAt: null,
    pdfUrl: null, shareToken: 'tok_abc123', templateId: 'default',
    createdAt: { seconds: now - 5 * day }, updatedAt: { seconds: now - 3 * day },
  },
  {
    id: 'qt-2', quoteNumber: 'MET-2026-0002', version: 1,
    dealId: 'deal-2', companyId: 'comp-2', contactId: 'cnt-3',
    companyName: 'Gospodarstwo Rolne Nowak', contactName: 'Piotr Nowak', companyNip: '6541237890',
    ownerId: 'user-1', title: 'Oferta Monitoring Sat Basic',
    season: '2025/2026',
    lineItems: [
      { id: 'qli-4', productId: 'prod-1', productName: 'Monitoring Satelitarny Basic', description: 'Mapy NDVI, wskazniki wegetacji', farmName: null, quantity: 180, quantityUnit: 'ha', unitPriceNet: 30, unitCost: 12, discountPercent: 0, discountAmount: 0, totalNet: 5400, totalCost: 2160, marginNet: 3240, vatRate: 23, vatAmount: 1242, totalGross: 6642, sortOrder: 1 },
    ],
    subtotalNet: 5400, discountType: 'none', discountValue: 0, discountAmount: 0,
    totalNet: 5400, vatAmount: 1242, totalGross: 6642,
    validUntil: { seconds: now + 21 * day }, paymentTerms: '14 dni',
    notes: null,
    status: 'sent',
    sentAt: { seconds: now - 7 * day }, viewedAt: { seconds: now - 5 * day }, acceptedAt: null, rejectedAt: null,
    pdfUrl: null, shareToken: 'tok_def456', templateId: 'default',
    createdAt: { seconds: now - 8 * day }, updatedAt: { seconds: now - 7 * day },
  },
  {
    id: 'qt-3', quoteNumber: 'MET-2026-0003', version: 1,
    dealId: 'deal-3', companyId: 'comp-3', contactId: 'cnt-4',
    companyName: 'Rolnicza Spoldzielnia Produkcyjna Zlotniki', contactName: 'Marek Zielinski', companyNip: '3217896540',
    ownerId: 'user-2', title: 'Oferta Premium + Meteo IoT',
    season: '2025/2026',
    lineItems: [
      { id: 'qli-5', productId: 'prod-2', productName: 'Monitoring Satelitarny Premium', description: 'Raporty tygodniowe + alerty', farmName: null, quantity: 850, quantityUnit: 'ha', unitPriceNet: 55, unitCost: 27, discountPercent: 0, discountAmount: 0, totalNet: 46750, totalCost: 22950, marginNet: 23800, vatRate: 23, vatAmount: 10752.50, totalGross: 57502.50, sortOrder: 1 },
      { id: 'qli-6', productId: 'prod-6', productName: 'Stacja Meteo IoT', description: '5 stacji pogodowych z czujnikami gleby', farmName: null, quantity: 5, quantityUnit: 'szt', unitPriceNet: 4200, unitCost: 540, discountPercent: 10, discountAmount: 2100, totalNet: 18900, totalCost: 2700, marginNet: 16200, vatRate: 23, vatAmount: 4347, totalGross: 23247, sortOrder: 2 },
    ],
    subtotalNet: 67750, discountType: 'percentage', discountValue: 3, discountAmount: 2032.50,
    totalNet: 65717.50, vatAmount: 15115.03, totalGross: 80832.53,
    validUntil: { seconds: now + 45 * day }, paymentTerms: '50% zaliczka, reszta 30 dni',
    notes: 'Oferta specjalna dla spoldzielni — rabat 3% + darmowy montaz stacji.',
    status: 'draft',
    sentAt: null, viewedAt: null, acceptedAt: null, rejectedAt: null,
    pdfUrl: null, shareToken: null, templateId: 'default',
    createdAt: { seconds: now - 2 * day }, updatedAt: { seconds: now - 1 * day },
  },
];

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export const mockActivities = [
  { id: 'act-1', type: 'call', subject: 'Rozmowa wstepna z Janem Kowalskim', body: 'Omowilismy potrzeby monitoringowe na sezon 2025/2026. Zainteresowany pakietem Agro360.', contactId: 'cnt-1', companyId: 'comp-1', dealId: 'deal-1', quoteId: null, callDuration: 1200, callDirection: 'outbound', createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: null, source: 'manual', createdAt: { seconds: now - 38 * day }, updatedAt: { seconds: now - 38 * day } },
  { id: 'act-2', type: 'visit', subject: 'Wizyta w gospodarstwie Kowalski', body: 'Obejrzalem pola, omowilismy zakres monitoringu. 480ha — 2 duze kompleksy pol.', contactId: 'cnt-1', companyId: 'comp-1', dealId: 'deal-1', quoteId: null, callDuration: null, callDirection: null, createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: { seconds: now - 30 * day }, source: 'manual', createdAt: { seconds: now - 30 * day }, updatedAt: { seconds: now - 30 * day } },
  { id: 'act-3', type: 'email', subject: 'Wyslanie oferty Agro360', body: 'Wyslalem oferte MET-2026-0001 na kwote 53 726,40 PLN brutto.', contactId: 'cnt-1', companyId: 'comp-1', dealId: 'deal-1', quoteId: 'qt-1', callDuration: null, callDirection: null, createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: null, source: 'system', createdAt: { seconds: now - 5 * day }, updatedAt: { seconds: now - 5 * day } },
  { id: 'act-4', type: 'note', subject: 'Follow-up po ofercie', body: 'Jan powiedzial ze przegadaja na zarządzie. Dac im tydzien.', contactId: 'cnt-1', companyId: 'comp-1', dealId: 'deal-1', quoteId: null, callDuration: null, callDirection: null, createdBy: 'user-1', assignedTo: null, dueDate: { seconds: now + 3 * day }, completedAt: null, source: 'manual', createdAt: { seconds: now - 2 * day }, updatedAt: { seconds: now - 2 * day } },
  { id: 'act-5', type: 'call', subject: 'Pierwszy kontakt — Piotr Nowak', body: 'Mlody rolnik, 180ha. Szuka podstawowego monitoringu. Umowilismy wysylke oferty.', contactId: 'cnt-3', companyId: 'comp-2', dealId: 'deal-2', quoteId: null, callDuration: 480, callDirection: 'outbound', createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: null, source: 'manual', createdAt: { seconds: now - 20 * day }, updatedAt: { seconds: now - 20 * day } },
  { id: 'act-6', type: 'email', subject: 'Wyslanie oferty Sat Basic', body: 'Oferta MET-2026-0002 wyslana.', contactId: 'cnt-3', companyId: 'comp-2', dealId: 'deal-2', quoteId: 'qt-2', callDuration: null, callDirection: null, createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: null, source: 'system', createdAt: { seconds: now - 8 * day }, updatedAt: { seconds: now - 8 * day } },
  { id: 'act-7', type: 'meeting', subject: 'Spotkanie wstepne — RSP Zlotniki', body: 'Spotkanie z prezesem Zielinskim. Zainteresowani pelnym wdrozeniem — 850ha, 5 stacji meteo.', contactId: 'cnt-4', companyId: 'comp-3', dealId: 'deal-3', quoteId: null, callDuration: null, callDirection: null, createdBy: 'user-2', assignedTo: null, dueDate: null, completedAt: { seconds: now - 15 * day }, source: 'manual', createdAt: { seconds: now - 15 * day }, updatedAt: { seconds: now - 15 * day } },
  { id: 'act-8', type: 'call', subject: 'Rozmowa z Katarzyna Lewandowska', body: 'Agronom z Agropartner. Techniczny lead, chca wiedziec jak dziala algorytm NDVI.', contactId: 'cnt-6', companyId: 'comp-5', dealId: 'deal-5', quoteId: null, callDuration: 900, callDirection: 'inbound', createdBy: 'user-2', assignedTo: null, dueDate: null, completedAt: null, source: 'manual', createdAt: { seconds: now - 4 * day }, updatedAt: { seconds: now - 4 * day } },
  { id: 'act-9', type: 'task', subject: 'Przygotowac oferte dla RSP Zlotniki', body: 'Finalizacja oferty Premium + Meteo IoT ze specjalnym rabatem.', contactId: 'cnt-4', companyId: 'comp-3', dealId: 'deal-3', quoteId: null, callDuration: null, callDirection: null, createdBy: 'user-2', assignedTo: 'user-2', dueDate: { seconds: now + 2 * day }, completedAt: null, source: 'manual', createdAt: { seconds: now - 3 * day }, updatedAt: { seconds: now - 3 * day } },
  { id: 'act-10', type: 'note', subject: 'Notatka ogolna — Wisniewski', body: 'Kontakt telefoniczny. Jeszcze niezdecydowany, ma porownac z konkurencja.', contactId: 'cnt-5', companyId: 'comp-4', dealId: 'deal-4', quoteId: null, callDuration: null, callDirection: null, createdBy: 'user-1', assignedTo: null, dueDate: null, completedAt: null, source: 'manual', createdAt: { seconds: now - 3 * day }, updatedAt: { seconds: now - 3 * day } },
];

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export const mockLeads = [
  {
    id: 'lead-1', phoneNumber: '+48601234567',
    firstName: 'Adam', lastName: 'Mazurek',
    regionId: 'mazowieckie/radomski', estimatedHectares: 150,
    estimatedCropTypes: ['pszenica', 'kukurydza'],
    source: 'manual', pipelineStatus: 'new',
    assignedTo: 'user-1', campaignId: null,
    notes: 'Z polecenia Jana Kowalskiego', tags: ['cold-call'],
    lastContactedAt: null, nextFollowUpAt: { seconds: now + 2 * day },
    rejectionReason: null,
    createdAt: { seconds: now - 3 * day }, updatedAt: { seconds: now - 3 * day },
  },
  {
    id: 'lead-2', phoneNumber: '+48609876543',
    firstName: 'Beata', lastName: 'Krawczyk',
    regionId: 'lubelskie/lubelski', estimatedHectares: 400,
    estimatedCropTypes: ['rzepak', 'pszenica', 'burak cukrowy'],
    source: 'referral', pipelineStatus: 'contacted',
    assignedTo: 'user-1', campaignId: null,
    notes: 'Duze gospodarstwo, zainteresowana monitoringiem premium', tags: ['premium'],
    lastContactedAt: { seconds: now - 1 * day }, nextFollowUpAt: { seconds: now + 5 * day },
    rejectionReason: null,
    createdAt: { seconds: now - 7 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'lead-3', phoneNumber: '+48505111222',
    firstName: 'Cezary', lastName: 'Duda',
    regionId: 'wielkopolskie/poznanski', estimatedHectares: 80,
    estimatedCropTypes: ['kukurydza'],
    source: 'inbound', pipelineStatus: 'interested',
    assignedTo: 'user-2', campaignId: null,
    notes: 'Sam sie zglosil po zobaczeniu reklamy', tags: [],
    lastContactedAt: { seconds: now - 2 * day }, nextFollowUpAt: { seconds: now + 3 * day },
    rejectionReason: null,
    createdAt: { seconds: now - 10 * day }, updatedAt: { seconds: now - 2 * day },
  },
  {
    id: 'lead-4', phoneNumber: '+48512333444',
    firstName: 'Dorota', lastName: 'Wozniak',
    regionId: 'dolnoslaskie/wroclawski', estimatedHectares: 220,
    estimatedCropTypes: ['pszenica', 'rzepak'],
    source: 'campaign', pipelineStatus: 'qualified',
    assignedTo: 'user-2', campaignId: null,
    notes: 'Kwalifikowana — gotowa do konwersji', tags: ['hot-lead'],
    lastContactedAt: { seconds: now - 1 * day }, nextFollowUpAt: null,
    rejectionReason: null,
    createdAt: { seconds: now - 14 * day }, updatedAt: { seconds: now - 1 * day },
  },
  {
    id: 'lead-5', phoneNumber: '+48600555666',
    firstName: 'Edward', lastName: 'Pietrzak',
    regionId: 'podkarpackie/rzeszowski', estimatedHectares: 45,
    estimatedCropTypes: ['ziemniaki'],
    source: 'manual', pipelineStatus: 'rejected',
    assignedTo: 'user-1', campaignId: null,
    notes: '', tags: [],
    lastContactedAt: { seconds: now - 5 * day }, nextFollowUpAt: null,
    rejectionReason: 'Za male gospodarstwo — ponizej minimalnego progu hektarowego',
    createdAt: { seconds: now - 20 * day }, updatedAt: { seconds: now - 5 * day },
  },
];

// ---------------------------------------------------------------------------
// Dashboard stats
// ---------------------------------------------------------------------------

export const mockDashboard = {
  openDeals: 5,
  pipelineValue: 175125,
  wonThisMonth: 1,
  lostThisMonth: 0,
  dealsByStage: [
    { stageId: 'stg-1', stageName: 'Lead', count: 1, value: 25600 },
    { stageId: 'stg-2', stageName: 'Kontakt nawiazany', count: 1, value: 2275 },
    { stageId: 'stg-3', stageName: 'Analiza potrzeb', count: 1, value: 96250 },
    { stageId: 'stg-4', stageName: 'Oferta wyslana', count: 1, value: 5400 },
    { stageId: 'stg-5', stageName: 'Negocjacje', count: 1, value: 45600 },
    { stageId: 'stg-6', stageName: 'Wygrana', count: 1, value: 7200 },
    { stageId: 'stg-7', stageName: 'Przegrana', count: 1, value: 1920 },
  ],
  quoteStats: {
    totalQuotes: 24,
    draftCount: 5,
    sentCount: 8,
    acceptedCount: 9,
    rejectedCount: 2,
    acceptanceRate: 37.5,
    totalAcceptedValue: 412500,
  },
  topConsultants: [
    { ownerId: 'user-1', ownerName: 'Jan Kowalski', acceptedQuotes: 5, totalRevenue: 225000 },
    { ownerId: 'user-2', ownerName: 'Anna Nowak', acceptedQuotes: 3, totalRevenue: 137500 },
    { ownerId: 'user-3', ownerName: 'Piotr Wisniewski', acceptedQuotes: 1, totalRevenue: 50000 },
  ],
  offerTrend: [
    { month: 'Wrz 2025', created: 3, accepted: 1, value: 45000 },
    { month: 'Paz 2025', created: 5, accepted: 2, value: 82000 },
    { month: 'Lis 2025', created: 4, accepted: 2, value: 91000 },
    { month: 'Gru 2025', created: 6, accepted: 3, value: 105000 },
    { month: 'Sty 2026', created: 3, accepted: 1, value: 42000 },
    { month: 'Lut 2026', created: 3, accepted: 0, value: 0 },
  ],
  productCategoryBreakdown: [
    { category: 'soil_analysis', label: 'Analizy glebowe', count: 42, revenue: 168000 },
    { category: 'precision_service', label: 'Precyzyjne uslugi', count: 28, revenue: 126000 },
    { category: 'consulting', label: 'Doradztwo', count: 15, revenue: 67500 },
    { category: 'pathogen_analysis', label: 'Analizy patogenow', count: 8, revenue: 32000 },
    { category: 'logistics', label: 'Logistyka', count: 5, revenue: 15000 },
    { category: 'soil_supplement', label: 'Nawozy', count: 3, revenue: 4000 },
  ],
  pipelineFunnel: [
    { stage: 'Szkic', count: 5, value: 85000 },
    { stage: 'Wyslana', count: 8, value: 156000 },
    { stage: 'Akceptowana', count: 9, value: 412500 },
    { stage: 'Odrzucona', count: 2, value: 38000 },
  ],
};

// ---------------------------------------------------------------------------
// Mock data lookup helpers — used by useCrm hooks
// ---------------------------------------------------------------------------

export const CRM_MOCK = {
  // List data
  contacts: mockContacts,
  companies: mockCompanies,
  deals: mockDeals,
  products: mockProducts,
  quotes: mockQuotes,
  activities: mockActivities,
  leads: mockLeads,
  pipelines: [mockPipeline],
  dashboard: mockDashboard,

  // Detail lookups
  getContact: (id: string) => mockContacts.find(c => c.id === id) ?? null,
  getCompany: (id: string) => mockCompanies.find(c => c.id === id) ?? null,
  getDeal: (id: string) => mockDeals.find(d => d.id === id) ?? null,
  getQuote: (id: string) => mockQuotes.find(q => q.id === id) ?? null,
  getLead: (id: string) => mockLeads.find(l => l.id === id) ?? null,
  getPipeline: (id: string) => (id === 'pipe-1' ? mockPipeline : null),

  // Filtered lists
  getContactsByCompany: (companyId: string) => mockContacts.filter(c => c.companyId === companyId),
  getDealsByCompany: (companyId: string) => mockDeals.filter(d => d.companyId === companyId),
  getDealsByContact: (contactId: string) => mockDeals.filter(d => d.contactId === contactId),
  getQuotesByDeal: (dealId: string) => mockQuotes.filter(q => q.dealId === dealId),
  getActivitiesByContact: (contactId: string) => mockActivities.filter(a => a.contactId === contactId),
  getActivitiesByCompany: (companyId: string) => mockActivities.filter(a => a.companyId === companyId),
  getActivitiesByDeal: (dealId: string) => mockActivities.filter(a => a.dealId === dealId),
};
