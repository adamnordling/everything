/** Fetching shared by the Sports & Esports sources. */
import { readRecord, writeJson } from '../../core/storage';

/** Long enough that clicking between leagues asks only once. */
const CACHE_MS = 60_000;
const cache = new Map<string, { at: number; data: Promise<unknown> }>();

async function request<T>(url: string): Promise<T> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as T;
}

export function getJson<T>(url: string): Promise<T> {
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.data as Promise<T>;
    const data = request<T>(url);
    cache.set(url, { at: Date.now(), data });
    // A failure is not worth remembering
    data.catch(() => cache.delete(url));
    return data;
}

export const forget = (): void => {
    cache.clear();
};

const KEPT_KEY = 'everything:sports-esports:answers:v1';
const KEPT_MS = 10 * 60_000;

/** For a service that counts requests: its answers are also kept across visits. */
export async function getKept<T>(url: string): Promise<T> {
    const read = (): Partial<Record<string, { at: number; data: T }>> =>
        readRecord(KEPT_KEY) as Partial<Record<string, { at: number; data: T }>>;
    const hit = read()[url];
    if (hit && Date.now() - hit.at < KEPT_MS) return hit.data;
    try {
        const data = await getJson<T>(url);
        // Read again, as other answers may have arrived meanwhile; old ones are dropped
        const fresh = Object.entries(read()).filter(([, kept]) => Date.now() - (kept?.at ?? 0) < KEPT_MS);
        writeJson(KEPT_KEY, { ...Object.fromEntries(fresh), [url]: { at: Date.now(), data } });
        return data;
    } catch (error) {
        if (hit) return hit.data;
        throw error;
    }
}

export const day = (daysFromNow: number): string =>
    new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

/** The year a season that starts after the summer is named after. */
export const season = (): number => new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
