/**
 * Seed script for 94 CRM products migrated from the agro-crm-offers SQLite database.
 *
 * Callable Cloud Function: crmSeedProducts({ force?: boolean })
 *
 * - Contains an inline array of all 94 products
 * - For each product: check if SKU (or name) exists -> skip if exists (unless force=true) -> create via CrmProduct.create() -> save
 * - Maps SQLite categories: pathogen -> pathogen_analysis, precision -> precision_service
 * - Returns { created: number, skipped: number, errors: string[] }
 */

import type { CallableRequest } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { createCrmProductId } from '@meteotrack/shared-kernel';
import { HttpAdapter } from '../http/HttpAdapter';
import { createFunction, getDb } from '../http/helpers';
import { CrmProduct } from '../../domain/entities/CrmProduct';
import type { CrmProductCategory, CrmServiceType } from '../../domain/entities/CrmProduct';
import { FirestoreCrmProductRepository } from './FirestoreCrmProductRepository';
import { productsCol } from './collections';

// ---------------------------------------------------------------------------
// Input validation
// ---------------------------------------------------------------------------

const SeedInputSchema = z.object({
  force: z.boolean().optional().default(false),
});

// ---------------------------------------------------------------------------
// Unit -> priceUnit mapping
// ---------------------------------------------------------------------------

const UNIT_MAP: Record<string, string> = {
  ha: 'PLN/ha',
  strefa: 'PLN/strefa',
  szt: 'PLN/szt',
  tona: 'PLN/tona',
  'próba': 'PLN/próba',
};

// ---------------------------------------------------------------------------
// SQLite category -> domain CrmProductCategory mapping
// ---------------------------------------------------------------------------

function mapCategory(sqliteCategory: string): CrmProductCategory {
  const mapping: Record<string, CrmProductCategory> = {
    pathogen: 'pathogen_analysis',
    precision: 'precision_service',
    soil_analysis: 'soil_analysis',
    consulting: 'consulting',
    logistics: 'logistics',
    soil_supplement: 'soil_supplement',
  };
  return mapping[sqliteCategory] ?? (sqliteCategory as CrmProductCategory);
}

// ---------------------------------------------------------------------------
// Raw product data from SQLite (94 active products)
// ---------------------------------------------------------------------------

interface RawProduct {
  readonly name: string;
  readonly sku: string | null;
  readonly category: string;
  readonly unit: string;
  readonly pricePerUnit: number;
  readonly vatRate: number;
  readonly serviceType: CrmServiceType | null;
  readonly turnaroundDays: number | null;
  readonly isPerHa: boolean;
}

const SEED_PRODUCTS: readonly RawProduct[] = [
  // -------------------------------------------------------------------------
  // consulting | doradztwo (7)
  // -------------------------------------------------------------------------
  {
    name: 'ACTIV - Doradztwo',
    sku: null,
    category: 'consulting',
    unit: 'szt',
    pricePerUnit: 1.0,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'ACTIV - Plany nawozowe',
    sku: null,
    category: 'consulting',
    unit: 'szt',
    pricePerUnit: 1.0,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dedykowane plany nawożenia tzw. Szkołą Poznańską / ha',
    sku: 'O50PLNSZKPZ01',
    category: 'consulting',
    unit: 'ha',
    pricePerUnit: 8.13,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Kompleksowy abonament roczny na System wspierania decyzji (DSS) 220,17 zł brutto / strefa',
    sku: 'R40-01',
    category: 'consulting',
    unit: 'strefa',
    pricePerUnit: 179.0,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Profesjonalne doradztwo',
    sku: null,
    category: 'consulting',
    unit: 'szt',
    pricePerUnit: 1000.0,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Trzyletnia gwarancja dostępu do Systemu wspierania decyzji (DSS) 330,25 zł brutto / strefa',
    sku: 'R40-02',
    category: 'consulting',
    unit: 'strefa',
    pricePerUnit: 268.5,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Zalecenia nawozowe dla warzyw / próba',
    sku: 'ZALW02',
    category: 'consulting',
    unit: 'próba',
    pricePerUnit: 8.13,
    vatRate: 23,
    serviceType: 'doradztwo',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // logistics | dojazd (2)
  // -------------------------------------------------------------------------
  {
    name: 'Usługa za dojazd do 10 hektarów',
    sku: 'O50D00',
    category: 'logistics',
    unit: 'szt',
    pricePerUnit: 243.9,
    vatRate: 23,
    serviceType: 'dojazd',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Usługa za dojazd do 10 hektarów - zlecenia inne',
    sku: 'O50D00I',
    category: 'logistics',
    unit: 'szt',
    pricePerUnit: 1057.0,
    vatRate: 23,
    serviceType: 'dojazd',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // pathogen_analysis | patogen (10)
  // -------------------------------------------------------------------------
  {
    name: 'Badania gleby na obecność nicieni tworzących cysty (mątwiki) / ha',
    sku: null,
    category: 'pathogen',
    unit: 'ha',
    pricePerUnit: 50.81,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Badania gleby na obecność nicieni tworzących cysty (mątwiki) / strefa',
    sku: null,
    category: 'pathogen',
    unit: 'strefa',
    pricePerUnit: 203.25,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Badania gleby na obecność nicieni wolnożyjących / ha',
    sku: null,
    category: 'pathogen',
    unit: 'ha',
    pricePerUnit: 68.29,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Badania gleby na obecność nicieni wolnożyjących / strefa',
    sku: null,
    category: 'pathogen',
    unit: 'strefa',
    pricePerUnit: 272.36,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Badanie gleby na obecność kiły kapusty (Plasmodiophora brassicae) / ha',
    sku: null,
    category: 'pathogen',
    unit: 'ha',
    pricePerUnit: 61.06,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Badanie gleby na obecność kiły kapusty (Plasmodiophora brassicae) / strefa',
    sku: null,
    category: 'pathogen',
    unit: 'strefa',
    pricePerUnit: 243.9,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Badanie gleby na obecność patogenu: Phytophthora sp. / ha',
    sku: null,
    category: 'pathogen',
    unit: 'ha',
    pricePerUnit: 54.88,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Badanie gleby na obecność patogenu: Phytophthora sp. / strefa',
    sku: null,
    category: 'pathogen',
    unit: 'strefa',
    pricePerUnit: 219.51,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Badanie gleby na obecność werticiliozy (Verticillium sp.) / ha',
    sku: null,
    category: 'pathogen',
    unit: 'ha',
    pricePerUnit: 65.04,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Badanie gleby na obecność werticiliozy (Verticillium sp.) / strefa',
    sku: null,
    category: 'pathogen',
    unit: 'strefa',
    pricePerUnit: 260.16,
    vatRate: 23,
    serviceType: 'patogen',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // precision_service | inne (1)
  // -------------------------------------------------------------------------
  {
    name: 'Wapno Nordkalk StandardCal / tona',
    sku: null,
    category: 'precision',
    unit: 'tona',
    pricePerUnit: 130.0,
    vatRate: 23,
    serviceType: 'inne',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // precision_service | integracja_jd (3)
  // -------------------------------------------------------------------------
  {
    name: 'Bezpłatne szkolenie z wykorzystania aplikacji do Rolnictwa Precyzyjnego typu John Deere Operations Center',
    sku: 'JD-WA00',
    category: 'precision',
    unit: 'szt',
    pricePerUnit: 1.0,
    vatRate: 23,
    serviceType: 'integracja_jd',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Cyfryzacja gospodarstwa z John Deere',
    sku: 'JD-WA02',
    category: 'precision',
    unit: 'szt',
    pricePerUnit: 53000.0,
    vatRate: 23,
    serviceType: 'integracja_jd',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Integracja z John Deere Operations Center / ha',
    sku: 'INT-JD-01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'integracja_jd',
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // precision_service | mapy_vra (11)
  // -------------------------------------------------------------------------
  {
    name: 'Efektywne mapy zmiennego nawożenia azotem w oparciu o produktywność pola oraz stres wodny / ha',
    sku: 'VRAAZ03',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 12.21,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Efektywne mapy zmiennego wysiewu w oparciu o produktywność pola oraz obszary narażone na suszę / ha',
    sku: 'VRS03',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 8.13,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego nawożenia azotem w oparciu o produktywność pola / ha',
    sku: 'VRAAZ01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 8.13,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego nawożenia azotem w oparciu o wyniki badań gleby / ha',
    sku: 'VRAAA02',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego nawożenia fosforem w oparciu o wyniki badań gleby / ha',
    sku: 'VRAFO01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego nawożenia magnezem w oparciu o wyniki badań gleby / ha',
    sku: 'VRAMA01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego nawożenia potasem w oparciu o wyniki badań gleby / ha',
    sku: 'VRAPO01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego wapnowania w oparciu o wyniki badań gleby / ha',
    sku: 'VRAWA01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Mapy zmiennego wysiewu w oparciu o produktywność pola / ha',
    sku: 'VRS01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 4.07,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Pilotażowa mapa żelaza pola / ha',
    sku: null,
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 8.05,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Pilotażowe mapy stresu wodnego lub obszarów potencjalnie narażonych na suszę / ha',
    sku: null,
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 8.05,
    vatRate: 23,
    serviceType: 'mapy_vra',
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // precision_service | ndvi (2)
  // -------------------------------------------------------------------------
  {
    name: 'Interwencyjny skan gospodarstwa w oparciu o technologię NDVI',
    sku: 'IN-SC-01',
    category: 'precision',
    unit: 'szt',
    pricePerUnit: 407.0,
    vatRate: 23,
    serviceType: 'ndvi',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Roczna usługa monitoringu NDVI dla gospodarstwa z interwencyjnym poborem gleby do pow. 10 hektarów na życzenie klienta',
    sku: 'MO-IP-01',
    category: 'precision',
    unit: 'szt',
    pricePerUnit: 406.0,
    vatRate: 23,
    serviceType: 'ndvi',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // precision_service | skanowanie (4)
  // -------------------------------------------------------------------------
  {
    name: 'Mapowanie pola za pomocą systemu RTK GPS / ha',
    sku: 'GPSFM01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 8.13,
    vatRate: 23,
    serviceType: 'skanowanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Skanowanie i badanie zasobności Interra®Scan gleby gospodarstwa / ha',
    sku: null,
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 186.0,
    vatRate: 23,
    serviceType: 'skanowanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Skanowanie i badanie zasobności SoilTrack gleby gospodarstwa / ha',
    sku: 'O50FTT01',
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 160.0,
    vatRate: 23,
    serviceType: 'skanowanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Skanowanie skanerem gamma (za 1ha)',
    sku: null,
    category: 'precision',
    unit: 'ha',
    pricePerUnit: 150.0,
    vatRate: 23,
    serviceType: 'skanowanie',
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | null (1)
  // -------------------------------------------------------------------------
  {
    name: 'Test Produkt',
    sku: null,
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 50.0,
    vatRate: 23,
    serviceType: null,
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | integracja_jd (2)
  // -------------------------------------------------------------------------
  {
    name: 'Kompleksowa usługa analiz prób glebowych z dwukierunkową integracją z John Deere Operations Center 240 zł / strefa',
    sku: 'O50WA02',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 195.12,
    vatRate: 23,
    serviceType: 'integracja_jd',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa analiz prób glebowych z dwukierunkową integracją z John Deere Operations Center 60 zł / ha',
    sku: 'O50WA01',
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 48.78,
    vatRate: 23,
    serviceType: 'integracja_jd',
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | pobor_prob (3)
  // -------------------------------------------------------------------------
  {
    name: 'Usługa poboru i badania nienaruszonych rdzeni gleby (0-60cm) / strefa - Pobór i badania pod rolnictwo węglowe w standardzie VERRA VCSVM0042',
    sku: 'O50FTT02',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 200.0,
    vatRate: 23,
    serviceType: 'pobor_prob',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Usługa poboru prób glebowych / ha',
    sku: null,
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 38.21,
    vatRate: 23,
    serviceType: 'pobor_prob',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Usługa poboru prób glebowych / strefa',
    sku: null,
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 152.03,
    vatRate: 23,
    serviceType: 'pobor_prob',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | proby_glebowe (5)
  // -------------------------------------------------------------------------
  {
    name: 'Kompleksowa usługa prób glebowych - metoda Mehlich III pełny / ha',
    sku: 'O50MH02',
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 40.65,
    vatRate: 23,
    serviceType: 'proby_glebowe',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Kompleksowa usługa prób glebowych - metoda Mehlich III pełny / strefa',
    sku: 'O50MH01',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 130.081,
    vatRate: 23,
    serviceType: 'proby_glebowe',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa prób glebowych - metoda sadownicza 160 zł / strefa',
    sku: null,
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 130.081,
    vatRate: 23,
    serviceType: 'proby_glebowe',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa prób glebowych 160 zł / strefa',
    sku: 'O50MR02',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 130.081,
    vatRate: 23,
    serviceType: 'proby_glebowe',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa prób glebowych 50 zł / ha',
    sku: 'O50MR01',
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 40.65,
    vatRate: 23,
    serviceType: 'proby_glebowe',
    turnaroundDays: null,
    isPerHa: true,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | proby_ogrodnicze (5)
  // -------------------------------------------------------------------------
  {
    name: 'Kompleksowa usługa poboru prób glebowych - metoda ogrodnicza (bez boru) / strefa',
    sku: 'O50MO06',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 175.6,
    vatRate: 23,
    serviceType: 'proby_ogrodnicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa poboru prób glebowych - metoda ogrodnicza (makroelementy) / ha',
    sku: 'O50MO03',
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 50.81,
    vatRate: 23,
    serviceType: 'proby_ogrodnicze',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Kompleksowa usługa poboru prób glebowych - metoda ogrodnicza (makroelementy) / strefa',
    sku: 'O50MO04',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 162.6,
    vatRate: 23,
    serviceType: 'proby_ogrodnicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa poboru prób glebowych - metoda ogrodnicza / ha',
    sku: 'O50MO01',
    category: 'soil_analysis',
    unit: 'ha',
    pricePerUnit: 58.94,
    vatRate: 23,
    serviceType: 'proby_ogrodnicze',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Kompleksowa usługa poboru prób glebowych - metoda ogrodnicza / strefa',
    sku: 'O50MO02',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 188.618,
    vatRate: 23,
    serviceType: 'proby_ogrodnicze',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // soil_analysis | proby_sadownicze (5)
  // -------------------------------------------------------------------------
  {
    name: 'Kompleksowa usługa analizy liści - metoda sadownicza',
    sku: 'O50ASL04',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 238.7,
    vatRate: 23,
    serviceType: 'proby_sadownicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Kompleksowa usługa prób glebowych - Metoda Sadownicza',
    sku: 'O50ASL01',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 238.7,
    vatRate: 23,
    serviceType: 'proby_sadownicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Podstawowa usługa prób glebowych - Metoda Sadownicza',
    sku: 'O50ASL06',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 219.481,
    vatRate: 23,
    serviceType: 'proby_sadownicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Porównawcza usługa analizy liści - metoda sadownicza',
    sku: 'O50ASL03',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 307.8,
    vatRate: 23,
    serviceType: 'proby_sadownicze',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Zaawansowana kompleksowa usługa prób glebowych - Metoda Sadownicza',
    sku: 'O50ASL02',
    category: 'soil_analysis',
    unit: 'strefa',
    pricePerUnit: 280.16,
    vatRate: 23,
    serviceType: 'proby_sadownicze',
    turnaroundDays: null,
    isPerHa: false,
  },

  // -------------------------------------------------------------------------
  // soil_supplement | doplata_badanie (33)
  // -------------------------------------------------------------------------
  {
    name: 'Analiza składu granulometrycznego gleby (LD) / strefa',
    sku: '001FT',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 50.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dodatkowe oznaczenie próchnicy / ha',
    sku: null,
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 7.04,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za FarmTech próby Platinium w akredytowanym laboratorium dla rolnictwa regeneratywnego / strefa',
    sku: 'O50PPF01',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 300.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za analizę pH w KCl, H2O, CaCl2 (do wyboru) lub zasolenie / ha',
    sku: 'O50PHKCI01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 2.5,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za analizę pH w KCl, H2O, CaCl2 (do wyboru) lub zasolenie / strefa',
    sku: 'O50PHKCI02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 10.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badania ekspres / ha',
    sku: 'O50E01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 4.06,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badania ekspres / strefa',
    sku: 'O50E02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 16.26,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badania makroelementów mR (P, K, Mg, pH) metodą rolniczą / strefa',
    sku: '050BR-02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 16.26,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badania na zawartość mikroelementów (Miedź, Cynk, Mangan, Żelazo) / ha',
    sku: 'O50MI03',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 8.54,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badania na zawartość mikroelementów (Miedź, Cynk, Mangan, Żelazo) / strefa',
    sku: 'O50MI04',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 34.15,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badania na zawartość mikroelementów (Miedź, Cynk, Mangan, Żelazo, Bor) / ha',
    sku: 'O50MI01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 13.01,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badania na zawartość mikroelementów (Miedź, Cynk, Mangan, Żelazo, Bor) / strefa',
    sku: 'O50MI02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 51.22,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie azotu mineralnego z oceną zawartości azotu (2 warstwy 0-30, 31-60cm) / ha',
    sku: 'O50AZ01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 8.5,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badanie azotu mineralnego z oceną zawartości azotu (2 warstwy 0-30, 31-60cm) / strefa',
    sku: 'O50AZ02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 34.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie makro Mehlich-III (P, K, Mg, Ca, S) + pH w 1M KCl / ha',
    sku: null,
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 8.33,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badanie makro+mikro Mehlich III pełny (P, K, Mg, Ca, S, Fe, Cu, Zn, Mn, B) + pH w 1M KCl / strefa',
    sku: 'O50DMH01',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 29.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie metali ciężkich / ha',
    sku: 'O50MC01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 100.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badanie metali ciężkich / strefa',
    sku: 'O50MC02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 400.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie próchnicy / ha',
    sku: 'O50PR01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 7.5,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badanie próchnicy / strefa',
    sku: 'O50PR02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 30.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie siarki siarczanowej (S-SO4) / ha',
    sku: 'O50SI01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 10.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za badanie siarki siarczanowej (S-SO4) / strefa',
    sku: 'O50SI02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 40.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za badanie w akredytowanym laboratorium dla rolnictwa regeneratywnego / strefa',
    sku: null,
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 300.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za oznaczenie kwasowości hydrolitycznej metodą Kappena / strefa',
    sku: 'O50KHMK02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 20.83,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za oznaczenie sumy zasad wymiennych metodą Kappena / strefa',
    sku: 'O50SZWMK02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 62.79,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za oznaczenie wapnia (Ca) / ha',
    sku: 'O50OW01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 3.13,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za oznaczenie wapnia (Ca) / strefa',
    sku: 'O50OW02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 12.5,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za pojemność wymiany kationów, efektywna (CEC) + kationy wymienne (K, Mg, Ca, Na) / ha',
    sku: 'O50KA03',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 12.75,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za pojemność wymiany kationów, efektywna (CEC) + kationy wymienne (K, Mg, Ca, Na) / strefa',
    sku: 'O50KA04',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 51.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Dopłata za pojemność wymiany kationów, efektywna (CEC) / ha',
    sku: 'O50KA01',
    category: 'soil_supplement',
    unit: 'ha',
    pricePerUnit: 11.25,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: true,
  },
  {
    name: 'Dopłata za pojemność wymiany kationów, efektywna (CEC) / strefa',
    sku: 'O50KA02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 45.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Oznaczenie składu granulometrycznego miernikiem laserowym / strefa',
    sku: 'SPEC-SG-02',
    category: 'soil_supplement',
    unit: 'strefa',
    pricePerUnit: 40.0,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
  {
    name: 'Pozostałości – akredytowane badanie na obecność i zawartość kilkuset substancji Środków Ochrony Roślin w produkcie końcowym',
    sku: 'O50ASL05',
    category: 'soil_supplement',
    unit: 'szt',
    pricePerUnit: 434.673,
    vatRate: 23,
    serviceType: 'doplata_badanie',
    turnaroundDays: null,
    isPerHa: false,
  },
] as const;

// ---------------------------------------------------------------------------
// Seed result type
// ---------------------------------------------------------------------------

interface SeedResult {
  created: number;
  skipped: number;
  errors: string[];
}

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

async function findByName(
  db: FirebaseFirestore.Firestore,
  name: string,
): Promise<boolean> {
  const snap = await productsCol(db)
    .where('name', '==', name)
    .limit(1)
    .get();
  return !snap.empty;
}

export const crmSeedProducts = createFunction(
  async (request: CallableRequest): Promise<SeedResult> => {
    const { force } = SeedInputSchema.parse(request.data ?? {});
    const db = getDb();
    const repo = new FirestoreCrmProductRepository(db);

    const result: SeedResult = { created: 0, skipped: 0, errors: [] };

    for (let i = 0; i < SEED_PRODUCTS.length; i++) {
      const raw = SEED_PRODUCTS[i];
      try {
        // --- Dedup check (skip if exists, unless force=true) ---------------
        if (!force) {
          if (raw.sku) {
            const existing = await repo.findBySku(raw.sku);
            if (existing) {
              result.skipped++;
              continue;
            }
          } else {
            const nameExists = await findByName(db, raw.name);
            if (nameExists) {
              result.skipped++;
              continue;
            }
          }
        }

        // --- Map fields ----------------------------------------------------
        const category: CrmProductCategory = mapCategory(raw.category);
        const priceUnit = UNIT_MAP[raw.unit] ?? `PLN/${raw.unit}`;
        const vatRate = raw.vatRate / 100;
        const pricingModel = raw.isPerHa ? 'per_hectare' as const : 'flat' as const;
        const shortName = raw.name.slice(0, 30);

        // --- Create domain entity ------------------------------------------
        const id = createCrmProductId(crypto.randomUUID());
        const product = CrmProduct.create({
          id,
          name: raw.name,
          shortName,
          description: '',
          category,
          pricingModel,
          basePrice: raw.pricePerUnit,
          priceUnit,
          vatRate,
          sku: raw.sku,
          serviceType: raw.serviceType,
          turnaroundDays: raw.turnaroundDays,
          isPerHa: raw.isPerHa,
          sortOrder: i + 1,
        });

        // --- Persist -------------------------------------------------------
        await repo.save(product);
        result.created++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`[${i + 1}] ${raw.name}: ${msg}`);
      }
    }

    return result;
  },
);
