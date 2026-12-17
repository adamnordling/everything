/** New releases by the artists you play, from the free iTunes catalogue. */

import { remember } from '../../core/remember';
import { readRecord, writeJson } from '../../core/storage';
import { leadArtist, pool } from './api';

const CACHE_KEY = 'everything:song-finder:cache:releases:v1';
const FRESH_MS = 12 * 60 * 60 * 1000;
const NEW_FOR = 365 * 24 * 60 * 60 * 1000;
/** Apple allows about twenty requests a minute. */
export const MAX_ARTISTS = 12;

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

/** Newest first. Kept for half a day, and only when every artist was answered for. */
export async function newReleases(artists: readonly string[]): Promise<Release[]> {
    const wanted = artists.slice(0, MAX_ARTISTS);
    const key = wanted.join('\n');
    const cached = readRecord(CACHE_KEY);
    if (cached['key'] === key && Date.now() - Number(cached['at']) < FRESH_MS && Array.isArray(cached['releases']))
        return cached['releases'] as Release[];
    let failed = 0;
    const found = await pool([...wanted], 2, async artist => {
        const url = `https://itunes.apple.com/search?media=music&entity=album&attribute=artistTerm&limit=50&country=${country()}&term=${encodeURIComponent(artist)}`;
        try {
            return readReleases(await getResults(url), artist, Date.now());
        } catch {
            failed++;
            return [];
        }
    });
    if (failed && failed === wanted.length) throw new Error('unreachable');
    const releases = [...new Map(found.flat().map(r => [r.id, r])).values()].sort((a, b) => b.at - a.at);
    if (!failed) writeJson(CACHE_KEY, { key, at: Date.now(), releases });
    return releases;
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
