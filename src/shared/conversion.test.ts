import { describe, expect, it } from 'vitest';
import { isValidKm, kmToMiles } from './conversion.js';

describe('conversion', () => {
  it.each([
    ['12.5', '7.77'],
    ['1', '0.62'],
    ['0', '0.00'],
    ['0.01', '0.01'],
    ['999999.99', '621370.99'],
  ])('converts kilometres to miles: %s km = %s miles', (km, miles) => {
    expect(isValidKm(km)).toBe(true);
    expect(kmToMiles(km)).toBe(miles);
  });

  it('rounds an exact half up', () => {
    // 5000 × 0.621371 is exactly 3106.855.
    expect(kmToMiles('5000')).toBe('3106.86');
  });

  it.each([
    '',
    ' 12',
    '12.',
    '.5',
    '1.234',
    '1234567',
    '-1',
    '1e3',
    '12,5',
    '12\n',
    '١٢',
    null,
    undefined,
    {},
  ])('refuses values outside the pattern: %j', (value) => {
    expect(isValidKm(value)).toBe(false);
    expect(() => kmToMiles(value as string)).toThrow(RangeError);
  });

  it.each([{ value: 12.5 }, { value: ['12.5'] }])(
    'refuses non-strings that read as a valid value: $value',
    ({ value }) => {
      expect(isValidKm(value)).toBe(false);
      expect(() => kmToMiles(value as unknown as string)).toThrow(RangeError);
    },
  );
});
