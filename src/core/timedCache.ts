/** Cache Storage answers stamped with when they were saved, so that their owner can judge their age. */

const SAVED = 'x-saved';

/** Undefined without storage, as in some private windows: everything is then fetched anew. */
export async function openCache(name: string): Promise<Cache | undefined> {
    try {
        return await caches.open(name);
    } catch {
        return undefined;
    }
}

/** When an answer was saved, in epoch ms; 0 for none. */
export const savedAt = (answer: Response | undefined): number => Number(answer?.headers.get(SAVED) ?? 0);

/** An answer to keep, stamped with the current time. */
export const stamped = (body: string): Response => new Response(body, { headers: { [SAVED]: String(Date.now()) } });

/** Deletes the answers saved longer than `maxAgeMs` ago. It reads every one, so nothing should wait for it. */
export async function dropOld(store: Cache, maxAgeMs: number): Promise<void> {
    for (const request of await store.keys()) {
        if (Date.now() - savedAt(await store.match(request)) > maxAgeMs) await store.delete(request);
    }
}

export interface SavedText {
    text: string;
    /** When it was answered, in epoch ms. */
    at: number;
    /** The network failed, so this is an older answer than was asked for. */
    stale: boolean;
    /** Set while an old answer is being replaced: the new one once it is saved, or undefined if that fails. */
    newer?: Promise<string | undefined>;
}

interface SavedFirst {
    /** Up to this age a saved answer is used without asking for a newer one. */
    maxAgeMs: number;
    /** Past this age a saved answer is only used when the network fails. */
    usableMs?: number;
    timeoutMs: number;
    /** Waits for the network even when there is a saved answer. */
    force?: boolean;
    /** Throws for an answer that is of no use, and returns false for one that should not be kept. */
    check?: (text: string) => unknown;
}

interface Download {
    text: Promise<string>;
    /** Whether it could be saved. */
    saved: Promise<boolean>;
}

/** Kept until the answer is saved, so that two parts asking for the same thing send one request. */
const downloads = new Map<string, Download>();

function download(store: Cache | undefined, url: string, { timeoutMs, check }: SavedFirst): Download {
    const running = downloads.get(url);
    if (running) return running;
    let isKept = store !== undefined;
    const text = fetch(url, { signal: AbortSignal.timeout(timeoutMs) }).then(async res => {
        if (!res.ok) throw new Error(`The source answered ${String(res.status)}`);
        const body = await res.text();
        isKept &&= check?.(body) !== false;
        return body;
    });
    const save = async (): Promise<boolean> => {
        try {
            const body = await text;
            if (isKept) await store?.put(url, stamped(body));
            return isKept;
        } catch {
            // Refused, or storage is full: the answer is then only good for this visit
            return false;
        } finally {
            downloads.delete(url);
        }
    };
    const started = { text, saved: save() };
    downloads.set(url, started);
    return started;
}

/**
 * The saved answer at once; one older than `maxAgeMs` is replaced in the background. Only an address that was not
 * asked for before waits for the network.
 */
export async function savedFirst(store: Cache | undefined, url: string, options: SavedFirst): Promise<SavedText> {
    const { maxAgeMs, usableMs = Infinity, force } = options;
    const hit = await store?.match(url);
    const age = Date.now() - savedAt(hit);
    if (!hit || force || age > usableMs) {
        try {
            return { text: await download(store, url, options).text, at: Date.now(), stale: false };
        } catch (error) {
            if (!hit) throw error;
            return { text: await hit.text(), at: savedAt(hit), stale: true };
        }
    }
    const answer = { text: await hit.text(), at: savedAt(hit), stale: false };
    if (age < maxAgeMs) return answer;
    const { text, saved } = download(store, url, options);
    // Unsaved, a redraw would only find the old answer and ask again
    return { ...answer, newer: saved.then(isSaved => (isSaved ? text : undefined)) };
}
