/** Guards for values read back from localStorage, where anything may have been edited or corrupted. */
export function safeHex(val: unknown, fallback: string): string {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

export function safeNum(val: unknown, fallback: number, min: number, max: number): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}
