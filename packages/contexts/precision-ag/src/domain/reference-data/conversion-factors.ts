/**
 * Conversion factors between oxide and elemental forms.
 * Source: Standard agrochemical conversion factors.
 */
export const CONVERSION_FACTORS = {
  P2O5_TO_P: 0.4364,
  P_TO_P2O5: 2.2914,
  K2O_TO_K: 0.8302,
  K_TO_K2O: 1.2046,
  MgO_TO_Mg: 0.6032,
  Mg_TO_MgO: 1.6583,
  CaO_TO_Ca: 0.7147,
  Ca_TO_CaO: 1.3992,
  SO3_TO_S: 0.4005,
  S_TO_SO3: 2.4969,
} as const;
