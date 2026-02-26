/**
 * Polish NIP (Numer Identyfikacji Podatkowej) validation utilities
 *
 * NIP is a 10-digit tax identification number used in Poland.
 * The last digit is a checksum computed using weights [6,5,7,2,3,4,5,6,7].
 */

const NIP_WEIGHTS = [6, 5, 7, 2, 3, 4, 5, 6, 7] as const;
const NIP_LENGTH = 10;

/**
 * Strips spaces and dashes from a NIP string, returning only digits.
 * @param nip - Raw NIP string (may contain spaces or dashes)
 * @returns Clean string containing only digits
 */
export function formatNip(nip: string): string {
  return nip.replace(/[\s-]/g, '');
}

/**
 * Checks whether the formatted NIP is exactly 10 digits.
 * @param nip - Raw or formatted NIP string
 * @returns true if the NIP is exactly 10 digits after formatting
 */
export function isValidNipFormat(nip: string): boolean {
  const cleaned = formatNip(nip);
  return /^\d{10}$/.test(cleaned);
}

/**
 * Validates the NIP checksum using the standard Polish algorithm.
 *
 * Algorithm:
 *   1. Multiply the first 9 digits by weights [6,5,7,2,3,4,5,6,7]
 *   2. Sum the products
 *   3. The check digit (10th digit) must equal sum % 11
 *   4. If sum % 11 === 10, the NIP is invalid
 *
 * @param nip - Raw or formatted NIP string
 * @returns true if the NIP has a valid checksum
 */
export function validateNipChecksum(nip: string): boolean {
  const cleaned = formatNip(nip);

  if (!isValidNipFormat(cleaned)) {
    return false;
  }

  const digits = cleaned.split('').map(Number);

  let sum = 0;
  for (let i = 0; i < NIP_LENGTH - 1; i++) {
    sum += digits[i] * NIP_WEIGHTS[i];
  }

  const checkDigit = sum % 11;

  // If modulo result is 10, the NIP is invalid per Polish specification
  if (checkDigit === 10) {
    return false;
  }

  return checkDigit === digits[NIP_LENGTH - 1];
}
