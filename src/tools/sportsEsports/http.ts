/** Fetching shared by all the sources. Answers are kept, so a new visit is quick. */

const STORE = 'everything-sports-esports-v1';
const KEEP_MS = 12 * 3_600_000;
/** Lists of matches can hold one that is being played, so they are asked for again sooner. */
export const SCORES_MS = 10 * 60_000;
/** Older than this, a saved score is too old to show while a newer one is on its way. */
export const SCORES_LATE_MS = 30 * 60_000;
const SCORES = /MatchSchedule|getmatchdata|\/events[a-z]*\.php|\/schedule\?|proMatches/;
/** Tables that change with every finished match. */
const TABLES_MS = 60 * 60_000;
const TABLES = /getbltable|lookuptable\.php|\/standings\?/;
/** Older answers are thrown out; until then they stand in when a source is down. */
const DROP_MS = 7 * 86_400_000;
const SAVED = 'x-saved';

/** Requests under way, so that two parts asking for the same thing send one. */
const pending = new Map<string, Promise<string>>();
/** Set by Refresh: answers saved before it are asked for again. */
let forgottenAt = 0;
let opened: Promise<Cache | undefined> | undefined;
/** Off while leagues are fetched ahead: their saved answers need no update until someone opens them. */
let updating = true;
const updates = new Set<string>();
let isChanged = false;
let onUpdate = (): void => undefined;

export const setUpdating = (on: boolean): void => {
    updating = on;
};

/** `run` is called when newer answers have replaced the saved ones that were handed out. */
export const whenUpdated = (run: () => void): void => {
    onUpdate = run;
};

/** Up to which age an answer is used as it is, and up to which it is used while a newer one is fetched. */
function ages(url: string): { fresh: number; late: number } {
    // A minute less than the page waits, so that its next look really asks again
    if (SCORES.test(url)) return { fresh: SCORES_MS - 60_000, late: SCORES_LATE_MS };
    return { fresh: TABLES.test(url) ? TABLES_MS : KEEP_MS, late: KEEP_MS };
}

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

async function download(url: string, store: Cache | undefined): Promise<{ body: string; isSaved: boolean }> {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(String(res.status));
    const body = await res.text();
    // Some refusals arrive as a success holding an error, which must not be kept
    if (/^\s*\{\s*"error"/.test(body)) throw new Error('The source refused');
    let isSaved = false;
    try {
        if (store) {
            await store.put(url, new Response(body, { headers: { [SAVED]: String(Date.now()) } }));
            isSaved = true;
        }
    } catch {
        // Storage is full: the answer is used without being kept
    }
    return { body, isSaved };
}

/** Fetches a newer answer in the background; the saved one stays when that fails. */
function update(url: string, store: Cache | undefined, old: string): void {
    if (updates.has(url)) return;
    updates.add(url);
    void download(url, store)
        .then(({ body, isSaved }) => {
            // Unsaved, a redraw would only find the old answer and ask again
            if (isSaved && body !== old) isChanged = true;
        })
        .catch(() => undefined)
        .finally(() => {
            updates.delete(url);
            if (updates.size || !isChanged) return;
            isChanged = false;
            onUpdate();
        });
}

async function load(url: string): Promise<string> {
    const mayUpdate = updating;
    const store = await (opened ??= open());
    const hit = await store?.match(url);
    const at = savedAt(hit);
    const age = Date.now() - at;
    const { fresh, late } = ages(url);
    if (hit && at > forgottenAt && age < late) {
        const saved = await hit.text();
        if (mayUpdate && age >= fresh) update(url, store, saved);
        return saved;
    }
    try {
        return (await download(url, store)).body;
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
