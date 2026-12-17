/** New releases by the artists you play, from the free iTunes catalogue. */

import { remember } from '../../core/remember';
import { readRecord, writeJson } from '../../core/storage';
import { leadArtist } from './api';

const CACHE_KEY = 'everything:song-finder:cache:releases:v2';
const FRESH_MS = 12 * 60 * 60 * 1000;
const NEW_FOR = 365 * 24 * 60 * 60 * 1000;
/** Apple allows about twenty requests a minute, and previews need some of them. */
const PER_MINUTE = 15;

export interface Release {
    id: number;
    title: string;
    artist: string;
    art: string;
    at: number;
    tracks: number;
}

export interface Track {
    id: number;
    title: string;
    artist: string;
    preview: string;
}

/** Only Apple's own picture and sound hosts are let onto the page. */
const appleUrl = (value: unknown): string => {
    const text = typeof value === 'string' ? value : '';
    return /^https:\/\/[\w.-]+\.(mzstatic|apple)\.com\//.test(text) ? text : '';
};

const askResults = async (url: string): Promise<Array<Record<string, unknown>>> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Request failed (${String(res.status)})`);
    const data = (await res.json()) as { results?: unknown };
    return Array.isArray(data.results) ? (data.results as Array<Record<string, unknown>>) : [];
};
const getResults = remember(60 * 60_000, askResults);

const country = (): string => (navigator.language.split('-')[1] ?? 'US').toUpperCase();

export function readReleases(results: Array<Record<string, unknown>>, artist: string, now: number): Release[] {
    const wanted = leadArtist(artist);
    return results.flatMap(r => {
        const id = r['collectionId'];
        const title = r['collectionName'];
        const by = r['artistName'];
        const at = Date.parse(String(r['releaseDate']));
        if (typeof id !== 'number' || typeof title !== 'string' || typeof by !== 'string') return [];
        // The search also answers with tributes and namesakes
        if (leadArtist(by) !== wanted || !(at > now - NEW_FOR)) return [];
        const art = appleUrl(r['artworkUrl100']).replace('100x100', '300x300');
        return [{ id, title, artist: by, art, at, tracks: Number(r['trackCount']) || 1 }];
    });
}

/** When the latest requests were made. */
const asked: number[] = [];

/** Waits for room under Apple's limit. False when the answer is no longer wanted. */
async function turn(wanted: () => boolean): Promise<boolean> {
    while (wanted()) {
        const now = Date.now();
        while (asked.length && now - (asked[0] ?? 0) >= 60_000) asked.shift();
        if (asked.length < PER_MINUTE) {
            asked.push(now);
            return true;
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    return false;
}

interface Kept {
    at: number;
    releases: Release[];
}

/**
 * Asks about every artist, reporting all that is found so far, newest first. Each artist's answer is kept for half a
 * day. False when it stopped early: no longer wanted, or Apple stopped answering.
 */
export async function newReleases(
    artists: readonly string[],
    wanted: () => boolean,
    report: (releases: Release[], checked: number) => void
): Promise<boolean> {
    const kept = new Map(
        Object.entries(readRecord(CACHE_KEY) as Record<string, Partial<Kept> | null>).flatMap(
            ([artist, entry]): Array<[string, Kept]> =>
                entry && Date.now() - Number(entry.at) < FRESH_MS && Array.isArray(entry.releases)
                    ? [[artist, entry as Kept]]
                    : []
        )
    );
    const found = new Map<number, Release>();
    let checked = 0;
    const add = (releases: readonly Release[]): void => {
        for (const release of releases) found.set(release.id, release);
        checked++;
    };
    const tell = (): void => {
        report(
            [...found.values()].sort((a, b) => b.at - a.at),
            checked
        );
    };

    const unknown = artists.filter(artist => !kept.has(artist));
    for (const artist of artists) add(kept.get(artist)?.releases ?? []);
    checked -= unknown.length;
    tell();

    let misses = 0;
    for (const artist of unknown) {
        if (!(await turn(wanted))) return false;
        const url = `https://itunes.apple.com/search?media=music&entity=album&attribute=artistTerm&limit=200&country=${country()}&term=${encodeURIComponent(artist)}`;
        try {
            const releases = readReleases(await getResults(url), artist, Date.now());
            kept.set(artist, { at: Date.now(), releases });
            writeJson(CACHE_KEY, Object.fromEntries(kept));
            add(releases);
            misses = 0;
        } catch {
            // Several in a row means offline or over the limit
            if (++misses >= 3) return false;
            checked++;
        }
        if (!wanted()) return false;
        tell();
    }
    return true;
}

export async function releaseTracks(id: number): Promise<Track[]> {
    const results = await getResults(
        `https://itunes.apple.com/lookup?id=${String(id)}&entity=song&country=${country()}`
    );
    return results.flatMap(r => {
        const trackId = r['trackId'];
        const title = r['trackName'];
        const artist = r['artistName'];
        if (r['wrapperType'] !== 'track' || typeof trackId !== 'number') return [];
        if (typeof title !== 'string' || typeof artist !== 'string') return [];
        return [{ id: trackId, title, artist, preview: appleUrl(r['previewUrl']) }];
    });
}
