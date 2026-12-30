/** Up to six whole digits and at most two decimals, with a point. */
export const KM_PATTERN: RegExp = /^\d{1,6}(\.\d{1,2})?$/;

const MILES_PER_KM_MILLIONTHS = 621_371n;
const MILLION = 1_000_000n;

export function isValidKm(value: unknown): value is string {
  return typeof value === 'string' && KM_PATTERN.test(value);
}

/**
 * Converts kilometres to miles, rounded half up to two decimals. Works on whole hundredths as
 * BigInt, because floating point is wrong at exact halves.
 */
export function kmToMiles(km: string): string {
  if (!isValidKm(km)) {
    throw new RangeError('km must have 1 to 6 digits and at most 2 decimals');
  }
  const [whole = '', fraction = ''] = km.split('.');
  const kmHundredths = BigInt(whole + fraction.padEnd(2, '0'));
  const milesHundredths = (kmHundredths * MILES_PER_KM_MILLIONTHS + MILLION / 2n) / MILLION;
  const digits = milesHundredths.toString().padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
