// =============================================================================
// NEWS DATA: IN-MEMORY FEEDS AND THREADS, BACKGROUND PRELOAD, CACHE BETWEEN RELOADS
// =============================================================================

import { COMPACT_LAYOUT, savesData, wait } from '../../../core/dom';
import { SOURCES, type Source, type Story, type Thread } from './newsSources';

export interface Feed {
    stories: Story[];
    nextPage: number;
    done: boolean;
    fetchedAt: number;
}

export const SESSION_MS = 60 * 60 * 1000;
/** Pauses before headlines that failed are asked for again. */
const RETRY_AFTER_MS = [1500, 5000];

const CACHE_NAME = 'everything-news';
const CACHE_URL = '/news-session.json';

const feeds = new Map<string, Feed>();
const threads = new Map<string, Thread>();
const pendingPages = new Map<string, Promise<Feed>>();
const pendingThreads = new Map<string, Promise<Thread>>();

/** Phones return to the same spot after a reload, so they keep the list longer. */
const mobileMedia = window.matchMedia(COMPACT_LAYOUT);
const keepMs = (): number => (mobileMedia.matches ? SESSION_MS : 10 * 60 * 1000);
const canPersist = (): boolean => 'caches' in window;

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

/** Loads what the last visit saved, dropping any feed that is too old. */
export async function restoreCache(): Promise<void> {
    if (!canPersist()) return;
    try {
        const response = await (await caches.open(CACHE_NAME)).match(CACHE_URL);
        if (!response) return;
        const saved = (await response.json()) as { feeds: [string, Feed][]; threads: [string, Thread][] };
        for (const [id, feed] of saved.feeds) {
            if (Date.now() - feed.fetchedAt < keepMs() && !feeds.has(id)) feeds.set(id, feed);
        }
        for (const [key, thread] of saved.threads) {
            if (feeds.has(key.split(':')[0] as string)) threads.set(key, thread);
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

/** The headlines so far, or the first page. A source that does not answer is asked twice more before giving up. */
export async function getFeed(source: Source): Promise<Feed> {
    for (const pause of RETRY_AFTER_MS) {
        try {
            return feeds.get(source.id) ?? (await loadPage(source));
        } catch {
            await wait(pause);
        }
    }
    return feeds.get(source.id) ?? loadPage(source);
}

/** Swaps a feed for today's headlines; the old one stays until the new one is here. */
export async function renewFeed(source: Source): Promise<void> {
    const stories = (await source.list(0)).filter(story => story.title);
    if (stories.length === 0) throw new Error('Empty feed');
    forget(source);
    feeds.set(source.id, { stories, nextPage: 1, done: false, fetchedAt: Date.now() });
    persist();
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

/** Fetches every tab's headlines; comments wait until a story is wanted, which keeps within API limits. */
export async function preload(): Promise<void> {
    if (savesData()) return;
    await Promise.allSettled(SOURCES.map(getFeed));
}
