/** Colour maths: conversions, contrast and dominant-colour extraction. Pure functions. */

export interface Rgb {
    r: number;
    g: number;
    b: number;
}

const hex2 = (n: number): string => Math.round(n).toString(16).padStart(2, '0');
export const toHex = ({ r, g, b }: Rgb): string => `#${hex2(r)}${hex2(g)}${hex2(b)}`.toUpperCase();

export function parseHex(s: string): Rgb | null {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
    if (!m) return null;
    const h = (m[1] as string).length === 3 ? Array.from(m[1] as string, c => c + c).join('') : (m[1] as string);
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHsl({ r, g, b }: Rgb): [number, number, number] {
    const R = r / 255;
    const G = g / 255;
    const B = b / 255;
    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) return [0, 0, Math.round(l * 100)];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h: number;
    if (max === R) h = ((G - B) / d + 6) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

export function toHsv({ r, g, b }: Rgb): [number, number, number] {
    const R = r / 255;
    const G = g / 255;
    const B = b / 255;
    const max = Math.max(R, G, B);
    const d = max - Math.min(R, G, B);
    let h = 0;
    if (d !== 0) {
        if (max === R) h = ((G - B) / d + 6) % 6;
        else if (max === G) h = (B - R) / d + 2;
        else h = (R - G) / d + 4;
    }
    return [Math.round(h * 60), Math.round(max === 0 ? 0 : (d / max) * 100), Math.round(max * 100)];
}

export function toCmyk({ r, g, b }: Rgb): [number, number, number, number] {
    const k = 1 - Math.max(r, g, b) / 255;
    if (k >= 1) return [0, 0, 0, 100];
    const c = (1 - r / 255 - k) / (1 - k);
    const m = (1 - g / 255 - k) / (1 - k);
    const y = (1 - b / 255 - k) / (1 - k);
    return [Math.round(c * 100), Math.round(m * 100), Math.round(y * 100), Math.round(k * 100)];
}

const lin = (v: number): number => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** OKLCH as [lightness 0-100, chroma, hue degrees]. */
export function toOklch({ r, g, b }: Rgb): [number, number, number] {
    const R = lin(r);
    const G = lin(g);
    const B = lin(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.hypot(A, Bb);
    const h = C < 0.0004 ? 0 : ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360;
    return [Math.round(L * 1000) / 10, Math.round(C * 1000) / 1000, Math.round(h)];
}

export const luminance = ({ r, g, b }: Rgb): number => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

export function contrast(a: Rgb, b: Rgb): number {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export interface Swatch {
    rgb: Rgb;
    share: number;
}

/** Median-cut quantisation over a sampled pixel set. Fully transparent pixels are ignored. */
export function dominantColors(data: Uint8ClampedArray, count: number): Swatch[] {
    const total = data.length / 4;
    const step = Math.max(1, Math.floor(total / 60000));
    const px: number[][] = [];
    for (let i = 0; i < total; i += step) {
        const o = i * 4;
        if ((data[o + 3] as number) < 128) continue;
        px.push([data[o] as number, data[o + 1] as number, data[o + 2] as number]);
    }
    if (px.length === 0) return [];
    const boxes: number[][][] = [px];
    while (boxes.length < count) {
        let idx = -1;
        let bestRange = 0;
        let bestCh = 0;
        boxes.forEach((box, i) => {
            if (box.length < 2) return;
            for (let ch = 0; ch < 3; ch++) {
                let lo = 255;
                let hi = 0;
                for (const p of box) {
                    if ((p[ch] as number) < lo) lo = p[ch] as number;
                    if ((p[ch] as number) > hi) hi = p[ch] as number;
                }
                const range = (hi - lo) * Math.sqrt(box.length);
                if (range > bestRange) {
                    bestRange = range;
                    idx = i;
                    bestCh = ch;
                }
            }
        });
        if (idx < 0) break;
        const box = (boxes[idx] as number[][]).sort((a, b) => (a[bestCh] as number) - (b[bestCh] as number));
        const mid = Math.floor(box.length / 2);
        boxes.splice(idx, 1, box.slice(0, mid), box.slice(mid));
    }
    return boxes
        .map(box => {
            const sum = box.reduce(
                (acc, p) => [
                    (acc[0] as number) + (p[0] as number),
                    (acc[1] as number) + (p[1] as number),
                    (acc[2] as number) + (p[2] as number)
                ],
                [0, 0, 0]
            );
            const n = box.length;
            return {
                rgb: {
                    r: Math.round((sum[0] as number) / n),
                    g: Math.round((sum[1] as number) / n),
                    b: Math.round((sum[2] as number) / n)
                },
                share: n / px.length
            };
        })
        .sort((a, b) => b.share - a.share);
}
