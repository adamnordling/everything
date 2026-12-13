import { describe, expect, it } from 'vitest';
import { monthlyTax, type TaxRow } from './taxData';

/** Made-up rows in the shape of a Skatteverket table: kronor first, then a percentage for high salaries. */
const table: TaxRow[] = [
    { from: 1, to: 2000, percent: false, under66: 0, over66: 0 },
    { from: 34801, to: 35000, percent: false, under66: 6709, over66: 4000 },
    { from: 80001, to: Infinity, percent: true, under66: 34, over66: 30 }
];

describe('tax withheld', () => {
    it('reads the row the salary falls in, edges included', () => {
        expect(monthlyTax(table, 34801, false)).toBe(6709);
        expect(monthlyTax(table, 35000, false)).toBe(6709);
        expect(monthlyTax(table, 35000, true)).toBe(4000);
    });

    it('takes a percentage on high salaries', () => {
        expect(monthlyTax(table, 90000, false)).toBe(30600);
    });

    it('is zero without a salary and unknown outside the table', () => {
        expect(monthlyTax(table, 0, false)).toBe(0);
        expect(monthlyTax(table, 50000, false)).toBeNull();
    });
});
