/**
 * localStorage that never throws: it can be full or blocked, and may hold anything.
 * What a value should look like is for its owner to check.
 */

export function readText(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** False when the value could not be saved; it then lasts only for this visit. */
export function writeText(key: string, value: string): boolean {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch {
        return false;
    }
}

export function removeKey(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch {
        // Storage blocked: there is nothing to remove
    }
}

/** The parsed value, or null when it is missing or not JSON. */
export function readJson(key: string): unknown {
    try {
        return JSON.parse(readText(key) ?? 'null') as unknown;
    } catch {
        return null;
    }
}

/** The stored object, or an empty one when there is none. */
export function readRecord(key: string): Record<string, unknown> {
    const value = readJson(key);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
}

/** The stored array's objects; anything else in it is dropped. */
export function readList(key: string): object[] {
    const value = readJson(key);
    if (!Array.isArray(value)) return [];
    return (value as unknown[]).filter((item): item is object => typeof item === 'object' && item !== null);
}

export const writeJson = (key: string, value: unknown): boolean => writeText(key, JSON.stringify(value));
