/** Unbiased randomness from the Web Crypto API (rejection sampling, no modulo bias). */

export function randInt(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    const range = 0x100000000;
    const limit = range - (range % maxExclusive);
    const buf = new Uint32Array(1);
    do {
        crypto.getRandomValues(buf);
    } while ((buf[0] as number) >= limit);
    return (buf[0] as number) % maxExclusive;
}

export const randRange = (min: number, max: number): number => min + randInt(max - min + 1);
export const randFloat = (): number => {
    const b = new Uint32Array(1);
    crypto.getRandomValues(b);
    return (b[0] as number) / 0x100000000;
};

export function shuffle<T>(items: readonly T[]): T[] {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = randInt(i + 1);
        [a[i], a[j]] = [a[j] as T, a[i] as T];
    }
    return a;
}

/** `count` distinct integers from [min, max]. */
export function sample(min: number, max: number, count: number): number[] {
    const size = max - min + 1;
    if (count >= size) return shuffle(Array.from({ length: size }, (_, i) => min + i));
    const seen = new Set<number>();
    while (seen.size < count) seen.add(randRange(min, max));
    return Array.from(seen);
}
