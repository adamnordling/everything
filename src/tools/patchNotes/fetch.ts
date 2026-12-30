import { dropOld, openCache, savedFirst } from '../../core/timedCache';

const STORE = 'everything-patch-notes-v1';
const HOUR_MS = 3_600_000;
/** Lists of versions are asked for again after this long, behind the saved one. */
export const LIST_MS = HOUR_MS;
/** Notes of an older version no longer change. */
export const SETTLED_MS = 7 * 24 * HOUR_MS;
/** Copies this old are deleted; until then they are shown at once while a newer one is fetched. */
const DROP_MS = 90 * 24 * HOUR_MS;

let opened: Promise<Cache | undefined> | undefined;
let onUpdate = (): void => undefined;

/** `run` is called when a newer answer has replaced a saved one that was handed out. */
export const whenUpdated = (run: () => void): void => {
    onUpdate = run;
};

async function open(): Promise<Cache | undefined> {
    const store = await openCache(STORE);
    if (store) void dropOld(store, DROP_MS).catch(() => undefined);
    return store;
}

/** The saved copy when there is one, asked for again in the background once it is older than `maxAgeMs`. */
export async function getText(url: string, maxAgeMs: number): Promise<string> {
    const { text, newer } = await savedFirst(await (opened ??= open()), url, { maxAgeMs, timeoutMs: 30_000 });
    void newer?.then(found => {
        if (found !== undefined && found !== text) onUpdate();
    });
    return text;
}

/** Answers of `getLater` that came after the page was drawn. */
const arrived = new Map<string, string>();

/** For what the page can do without: nothing while it is fetched, after which the page is told to draw again. */
export async function getLater(url: string, maxAgeMs: number): Promise<string | undefined> {
    const text = arrived.get(url);
    if (text !== undefined) return text;
    if (await (await (opened ??= open()))?.match(url)) return getText(url, maxAgeMs);
    void getText(url, maxAgeMs)
        .then(body => {
            arrived.set(url, body);
            onUpdate();
        })
        .catch(() => undefined);
    return undefined;
}

export const getJson = async (url: string, maxAgeMs: number): Promise<unknown> =>
    JSON.parse(await getText(url, maxAgeMs)) as unknown;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const str = (value: unknown): string => (typeof value === 'string' ? value : '');

export const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? (value as unknown[]) : []);
