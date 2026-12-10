// =============================================================================
// NEWS DATA: IN-MEMORY FEEDS AND THREADS, BACKGROUND PRELOAD, MOBILE SESSION CACHE
// =============================================================================

import { SOURCES, type Source, type Story, type Thread } from './newsSources';

export interface Feed {
    stories: Story[];
    nextPage: number;
    done: boolean;
    fetchedAt: number;
}

export const SESSION_MS = 60 * 60 * 1000;

const CACHE_NAME = 'everything-news';
const CACHE_URL = '/news-session.json';
const PRELOAD_MAX_FAILURES = 3;

const feeds = new Map<string, Feed>();
const threads = new Map<string, Thread>();
const pendingPages = new Map<string, Promise<Feed>>();
const pendingThreads = new Map<string, Promise<Thread>>();

// Only phones keep a copy between reloads; desktop always starts from fresh data
const mobileMedia = window.matchMedia('(max-width: 768px)');
const canPersist = (): boolean => mobileMedia.matches && 'caches' in window;

let saveTimer: number | undefined;

/** Cache Storage rather than localStorage: long comment threads would overflow the 5 MB quota. */
function persist(): void {
    if (!canPersist()) return;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
        const body = JSON.stringify({ feeds: [...feeds], threads: [...threads] });
        void caches
            .open(CACHE_NAME)
            .then(cache => cache.put(CACHE_URL, new Response(body)))
            .catch(() => undefined);
    }, 1000);
}

/** Loads the saved session, dropping any feed older than the session length. */
export async function restoreCache(): Promise<void> {
    if (!canPersist()) return;
    try {
        const response = await (await caches.open(CACHE_NAME)).match(CACHE_URL);
        if (!response) return;
        const saved = (await response.json()) as { feeds: [string, Feed][]; threads: [string, Thread][] };
        for (const [id, feed] of saved.feeds) {
            if (Date.now() - feed.fetchedAt < SESSION_MS && !feeds.has(id)) feeds.set(id, feed);
        }
        for (const [key, thread] of saved.threads) {
            if (feeds.has(key.split(':')[0])) threads.set(key, thread);
        }
    } catch {
        // A missing or corrupt cache only means fetching again
    }
}

export const peekFeed = (source: Source): Feed | undefined => feeds.get(source.id);
export const isLoadingPage = (source: Source): boolean => pendingPages.has(source.id);

/** Fetches the next page into the source's feed; concurrent callers share one request. */
export function loadPage(source: Source): Promise<Feed> {
    let pending = pendingPages.get(source.id);
    if (!pending) {
        const feed = feeds.get(source.id) ?? { stories: [], nextPage: 0, done: false, fetchedAt: Date.now() };
        pending = source
            .list(feed.nextPage)
            .then(stories => {
                // Rankings shift between requests, so a story can come back on a later page
                const seen = new Set(feed.stories.map(story => story.id));
                feed.stories.push(...stories.filter(story => story.title && !seen.has(story.id)));
                feed.nextPage += 1;
                feed.done = stories.length === 0;
                if (feed.stories.length === 0) throw new Error('Empty feed');
                feeds.set(source.id, feed);
                persist();
                return feed;
            })
            .finally(() => pendingPages.delete(source.id));
        pendingPages.set(source.id, pending);
    }
    return pending;
}

export function getFeed(source: Source): Promise<Feed> {
    const feed = feeds.get(source.id);
    return feed ? Promise.resolve(feed) : loadPage(source);
}

export function getThread(source: Source, story: Story): Promise<Thread> {
    const key = `${source.id}:${story.id}`;
    const thread = threads.get(key);
    if (thread) return Promise.resolve(thread);

    let pending = pendingThreads.get(key);
    if (!pending) {
        pending = source
            .thread(story)
            .then(result => {
                threads.set(key, result);
                persist();
                return result;
            })
            .finally(() => pendingThreads.delete(key));
        pendingThreads.set(key, pending);
    }
    return pending;
}

export function forget(source: Source): void {
    feeds.delete(source.id);
    for (const key of threads.keys()) {
        if (key.startsWith(`${source.id}:`)) threads.delete(key);
    }
}

/** Warms every tab and its comment threads: one request at a time per API, so none is flooded. */
export async function preload(): Promise<void> {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const warmSource = async (source: Source): Promise<void> => {
        const feed = await getFeed(source);
        const stories = feed.stories.filter(story => story.commentCount > 0).slice(0, source.preload?.threads);
        let failures = 0;
        for (const story of stories) {
            if (threads.has(`${source.id}:${story.id}`)) continue;
            if (source.preload) await new Promise(resolve => window.setTimeout(resolve, source.preload?.gapMs));
            await getThread(source, story).catch(() => (failures += 1));
            // Repeated errors usually mean a rate limit: leave the rest to load on demand
            if (failures >= PRELOAD_MAX_FAILURES) return;
        }
    };
    await Promise.allSettled(SOURCES.map(warmSource));
}
