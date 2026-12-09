/** Background removal for images with a plain or near-plain backdrop. No ML, no network. */

import type { Rgb } from './color';

export interface CutoutOptions {
    bg: Rgb;
    /** 0-100: how far a pixel may differ from the background colour and still count as background. */
    tolerance: number;
    /** 0-100: width of the soft edge ramp. */
    softness: number;
    /** Only remove background connected to the image border, so matching colours inside the subject survive. */
    contiguous: boolean;
    /** Pixels to shrink (negative) or grow (positive) the kept area by. */
    edge: number;
    /** Remove background colour bleeding into semi-transparent edge pixels. */
    defringe: boolean;
}

/** Perceptually weighted RGB distance ("redmean"), roughly 0-765. */
function dist(r: number, g: number, b: number, bg: Rgb): number {
    const rm = (r + bg.r) / 2;
    const dr = r - bg.r;
    const dg = g - bg.g;
    const db = b - bg.b;
    return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

/** Most common colour along the image border: a good guess at the backdrop. */
export function guessBackground(data: Uint8ClampedArray, w: number, h: number): Rgb {
    const counts = new Map<number, { n: number; r: number; g: number; b: number }>();
    const add = (x: number, y: number): void => {
        const o = (y * w + x) * 4;
        const key = ((data[o] >> 3) << 10) | ((data[o + 1] >> 3) << 5) | (data[o + 2] >> 3);
        const e = counts.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
        e.n++;
        e.r += data[o];
        e.g += data[o + 1];
        e.b += data[o + 2];
        counts.set(key, e);
    };
    const stepX = Math.max(1, Math.floor(w / 400));
    const stepY = Math.max(1, Math.floor(h / 400));
    for (let x = 0; x < w; x += stepX) {
        add(x, 0);
        add(x, h - 1);
    }
    for (let y = 0; y < h; y += stepY) {
        add(0, y);
        add(w - 1, y);
    }
    let best = { n: 0, r: 255, g: 255, b: 255 };
    counts.forEach(e => {
        if (e.n > best.n) best = e;
    });
    return { r: Math.round(best.r / best.n), g: Math.round(best.g / best.n), b: Math.round(best.b / best.n) };
}

/**
 * Returns an alpha channel (0-255, one byte per pixel) and, when defringing, adjusted colour data.
 * `src` is never modified.
 */
export function cutout(
    src: Uint8ClampedArray,
    w: number,
    h: number,
    o: CutoutOptions
): { alpha: Uint8Array; rgba: Uint8ClampedArray } {
    const n = w * h;
    const hard = o.tolerance * 3.2;
    const soft = Math.max(0.0001, o.softness * 3.2);
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = dist(src[i * 4], src[i * 4 + 1], src[i * 4 + 2], o.bg);

    // 1 = background
    const bgMask = new Uint8Array(n);
    if (o.contiguous) {
        const queue = new Int32Array(n);
        let head = 0;
        let tail = 0;
        const push = (i: number): void => {
            if (bgMask[i] === 0 && d[i] <= hard) {
                bgMask[i] = 1;
                queue[tail++] = i;
            }
        };
        for (let x = 0; x < w; x++) {
            push(x);
            push((h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
            push(y * w);
            push(y * w + w - 1);
        }
        while (head < tail) {
            const i = queue[head++];
            const x = i % w;
            if (x > 0) push(i - 1);
            if (x < w - 1) push(i + 1);
            if (i >= w) push(i - w);
            if (i < n - w) push(i + w);
        }
    } else {
        for (let i = 0; i < n; i++) if (d[i] <= hard) bgMask[i] = 1;
    }

    // Shrink / grow the kept area one pixel per pass (4-neighbour).
    let keep = bgMask.map(v => 1 - v);
    const passes = Math.min(8, Math.abs(Math.round(o.edge)));
    for (let p = 0; p < passes; p++) {
        const next = keep.slice();
        const grow = o.edge > 0;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = y * w + x;
                const self = keep[i];
                if (grow ? self === 1 : self === 0) continue;
                const hit =
                    (x > 0 && keep[i - 1] === (grow ? 1 : 0)) ||
                    (x < w - 1 && keep[i + 1] === (grow ? 1 : 0)) ||
                    (y > 0 && keep[i - w] === (grow ? 1 : 0)) ||
                    (y < h - 1 && keep[i + w] === (grow ? 1 : 0));
                if (hit) next[i] = grow ? 1 : 0;
            }
        }
        keep = next;
    }

    const alpha = new Uint8Array(n);
    const rgba = new Uint8ClampedArray(src);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (keep[i] === 0) continue;
            let a = 1;
            // Edge pixels (next to removed area) fade in proportionally to how far they are from the backdrop colour.
            const edge =
                (x > 0 && keep[i - 1] === 0) ||
                (x < w - 1 && keep[i + 1] === 0) ||
                (y > 0 && keep[i - w] === 0) ||
                (y < h - 1 && keep[i + w] === 0);
            if (edge && o.softness > 0) {
                a = Math.max(0, Math.min(1, (d[i] - hard * 0.55) / soft));
                if (a === 0) a = 0.001;
            }
            alpha[i] = Math.round(a * 255);
            if (o.defringe && a < 1) {
                const k = i * 4;
                // Solve C = a*F + (1-a)*B for the foreground colour F.
                rgba[k] = Math.max(0, Math.min(255, (src[k] - (1 - a) * o.bg.r) / a));
                rgba[k + 1] = Math.max(0, Math.min(255, (src[k + 1] - (1 - a) * o.bg.g) / a));
                rgba[k + 2] = Math.max(0, Math.min(255, (src[k + 2] - (1 - a) * o.bg.b) / a));
            }
        }
    }
    return { alpha, rgba };
}
