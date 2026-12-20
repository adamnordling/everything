import { openCache, savedAt, stamped } from '../../core/timedCache';

const STORE = 'everything-patch-notes-v1';
const HOUR_MS = 3_600_000;
/** Lists of versions: a new release shows up within this long, and nothing is fetched in between. */
export const LIST_MS = HOUR_MS;
/** Notes of an older version no longer change. */
export const SETTLED_MS = 7 * 24 * HOUR_MS;

/** An answer from the saved copy while it is young; an old copy is kept as the fallback when the source fails. */
export async function getText(url: string, maxAgeMs: number): Promise<string> {
    const store = await openCache(STORE);
    const saved = await store?.match(url);
    if (saved && Date.now() - savedAt(saved) < maxAgeMs) return saved.text();
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (!res.ok) throw new Error(`The source answered ${String(res.status)}`);
        const body = await res.text();
        try {
            await store?.put(url, stamped(body));
        } catch {
            // Storage is full or refused: the answer is still good for this visit
        }
        return body;
    } catch (error) {
        if (saved) return saved.text();
        throw error;
    }
}

export const getJson = async (url: string, maxAgeMs: number): Promise<unknown> =>
    JSON.parse(await getText(url, maxAgeMs)) as unknown;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const str = (value: unknown): string => (typeof value === 'string' ? value : '');

export const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? (value as unknown[]) : []);
