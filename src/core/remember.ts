/**
 * Keeps answers in memory for this visit: the same question within `ms` is asked once, also while the first is still
 * under way. Failures are not kept, so trying again asks again.
 */
export function remember<T>(ms: number, ask: (key: string) => Promise<T>): (key: string) => Promise<T> {
    const kept = new Map<string, { at: number; answer: Promise<T> }>();
    return key => {
        for (const [old, { at }] of kept) if (Date.now() - at > ms) kept.delete(old);
        const hit = kept.get(key);
        if (hit) return hit.answer;
        const entry = { at: Date.now(), answer: ask(key) };
        kept.set(key, entry);
        entry.answer.catch(() => {
            if (kept.get(key) === entry) kept.delete(key);
        });
        return entry.answer;
    };
}
