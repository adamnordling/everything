import { describe, expect, it } from 'vitest';
import { contrast, dominantColors, parseHex, toCmyk, toHex, toHsl, toHsv, toOklch } from './color';

const red = { r: 255, g: 0, b: 0 };
const black = { r: 0, g: 0, b: 0 };
const white = { r: 255, g: 255, b: 255 };

describe('colour maths', () => {
    it('reads and writes hex', () => {
        expect(parseHex('#fff')).toEqual(white);
        expect(parseHex('FF0000')).toEqual(red);
        expect(parseHex('#12345')).toBeNull();
        expect(toHex(red)).toBe('#FF0000');
    });

    it('converts to other models', () => {
        expect(toHsl(red)).toEqual([0, 100, 50]);
        expect(toHsv(red)).toEqual([0, 100, 100]);
        expect(toCmyk(black)).toEqual([0, 0, 0, 100]);
        expect(toOklch(white)).toEqual([100, 0, 0]);
    });

    it('gives the WCAG contrast ratio', () => {
        expect(contrast(black, white)).toBeCloseTo(21, 5);
        expect(contrast(white, white)).toBe(1);
    });

    it('finds the colours of an image and skips transparent pixels', () => {
        const pixels = new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 0]);
        expect(dominantColors(pixels, 4)[0]?.rgb).toEqual(red);
    });
});
