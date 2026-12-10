import { describe, expect, it } from 'vitest';
import { CATEGORIES, convert, format, parseNumber } from './units';

function run(categoryId: string, value: number, fromId: string, toId: string): number {
    const category = CATEGORIES.find(c => c.id === categoryId);
    const from = category?.units.find(u => u.id === fromId);
    const to = category?.units.find(u => u.id === toId);
    if (!category || !from || !to) throw new Error(`unknown unit: ${categoryId} ${fromId} ${toId}`);
    return convert(category, value, from, to);
}

describe('unit conversion', () => {
    it.each([
        ['length', 1, 'km', 'mi', 0.621371192],
        ['length', 1, 'in', 'cm', 2.54],
        ['length', 1, 'mil', 'km', 10],
        ['weight', 1, 'kg', 'lb', 2.204622622],
        ['volume', 1, 'msk', 'ml', 15],
        ['speed', 36, 'kmh', 'ms', 10],
        ['data', 1, 'gb', 'gib', 0.931322575],
        ['time', 2, 'd', 'h', 48]
    ])('%s: %d %s in %s', (category, value, from, to, expected) => {
        expect(run(category, value, from, to)).toBeCloseTo(expected, 8);
    });

    it('treats temperature as a scale, not a ratio', () => {
        expect(run('temperature', 0, 'c', 'f')).toBe(32);
        expect(run('temperature', -40, 'c', 'f')).toBe(-40);
        expect(run('temperature', 100, 'c', 'k')).toBeCloseTo(373.15, 10);
    });

    it('reads Swedish and English numbers', () => {
        expect(parseNumber('1 234,5')).toBe(1234.5);
        expect(parseNumber('1234.5')).toBe(1234.5);
        expect(parseNumber('')).toBeNaN();
        expect(parseNumber('abc')).toBeNaN();
    });

    it('hides floating-point noise', () => {
        expect(format(0.1 + 0.2)).toBe('0.3');
        expect(format(Number.NaN)).toBe('–');
    });
});
