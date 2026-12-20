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
