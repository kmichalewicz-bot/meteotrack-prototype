/**
 * Agronomic soil category used in the Poznań School methodology.
 * Different from field-level soil type - this is a simplified 4-class system.
 */
export type AgronomicSoilCategory = 'bardzo_lekka' | 'lekka' | 'srednia' | 'ciezka';

export type LabMethod = 'egner' | 'mehlich_m3';

export type Nutrient = 'P2O5' | 'K2O' | 'MgO';
