import type { CrmProductCategory, CrmServiceType } from '../entities/CrmProduct';

export const PRODUCT_CATEGORY_LABELS: Record<CrmProductCategory, string> = {
  soil_analysis: 'Badania gleby',
  precision_service: 'Rolnictwo precyzyjne',
  pathogen_analysis: 'Badania patogenów',
  consulting: 'Doradztwo',
  logistics: 'Logistyka',
  soil_supplement: 'Dopłaty do badań',
  equipment: 'Sprzęt',
  bundle: 'Pakiety',
  subscription: 'Subskrypcje',
};

export const SERVICE_TYPE_LABELS: Record<CrmServiceType, string> = {
  proby_glebowe: 'Próby glebowe',
  proby_sadownicze: 'Próby sadownicze',
  proby_ogrodnicze: 'Próby ogrodnicze',
  pobor_prob: 'Pobór prób',
  integracja_jd: 'Integracja John Deere',
  skanowanie: 'Skanowanie pól',
  mapy_vra: 'Mapy VRA',
  ndvi: 'Monitoring NDVI',
  patogen: 'Badania patogenów',
  doradztwo: 'Doradztwo',
  dojazd: 'Dojazd/transport',
  doplata_badanie: 'Dopłata do badania',
  inne: 'Inne',
};

export const DEFAULT_VAT_RATE = 23;
export const DEFAULT_ZONE_SIZE_HA = 4;
export const DEFAULT_VALIDITY_DAYS = 30;
