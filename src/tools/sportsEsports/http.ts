/** Fetching shared by all the sources. Answers are kept, so a new visit is quick. */

const STORE = 'everything-sports-esports-v1';
const KEEP_MS = 12 * 3_600_000;
/** Lists of matches can hold one that is being played, so they are asked for again sooner. */
export const SCORES_MS = 30 * 60_000;
const SCORES = /MatchSchedule|getmatchdata|\/events[a-z]*\.php|\/schedule\?|proMatches/;
/** Older answers are thrown out; until then they stand in when a source is down. */
const DROP_MS = 7 * 86_400_000;
const SAVED = 'x-saved';

/** Requests under way, so that two parts asking for the same thing send one. */
const pending = new Map<string, Promise<string>>();
/** Set by Refresh: answers saved before it are asked for again. */
let forgottenAt = 0;
let opened: Promise<Cache | undefined> | undefined;

const savedAt = (answer: Response | undefined): number => Number(answer?.headers.get(SAVED) ?? 0);

async function open(): Promise<Cache | undefined> {
    try {
        const store = await caches.open(STORE);
        for (const request of await store.keys()) {
            if (Date.now() - savedAt(await store.match(request)) > DROP_MS) await store.delete(request);
        }
        return store;
    } catch {
        // No storage, as in some private windows: everything is fetched anew
        return undefined;
    }
}

async function load(url: string): Promise<string> {
    const store = await (opened ??= open());
    const hit = await store?.match(url);
    const at = savedAt(hit);
    if (hit && at > forgottenAt && Date.now() - at < (SCORES.test(url) ? SCORES_MS : KEEP_MS)) return hit.text();
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.text();
        // Some refusals arrive as a success holding an error, which must not be kept
        if (/^\s*\{\s*"error"/.test(body)) throw new Error('The source refused');
        await store?.put(url, new Response(body, { headers: { [SAVED]: String(Date.now()) } })).catch(() => undefined);
        return body;
    } catch (error) {
        // An old answer beats none
        if (hit) return hit.text();
        throw error;
    }
}

export function getText(url: string): Promise<string> {
    const running = pending.get(url);
    if (running) return running;
    const request = load(url).finally(() => pending.delete(url));
    pending.set(url, request);
    return request;
}

export const getJson = async <T>(url: string): Promise<T> => JSON.parse(await getText(url)) as T;

export const forget = (): void => {
    forgottenAt = Date.now();
};

/** In UTC, which is how the sources date their matches. */
export const day = (daysFromNow: number): string =>
    new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

/** The year a season that starts after the summer is named after. */
export const season = (): number => new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
