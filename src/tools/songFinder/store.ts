/** What Song Finder remembers: your songs, the ones you liked, and your choices. */

import { readRecord, writeJson } from '../../core/storage';
import { openCache } from '../../core/timedCache';
import { type Candidate, type Recommendation, type Style, NICHE, STYLES } from './api';

export const STORAGE_KEY = 'everything:song-finder:v1';

export interface Seed {
    id: string;
    choices: Candidate[];
    picked: number;
    /** Matched on the title alone, so it may be a different song with the same name. */
    check: boolean;
}

export interface Liked extends Candidate {
    art: string;
    at: number;
    /** The playlist it was found for. */
    from?: string;
}

export interface Prefs {
    seeds: Seed[];
    liked: Liked[];
    style: Style;
    perArtist: number;
    discovery: boolean;
    niche: number;
    /** How many songs of a source For you goes by; the largest stands for all. */
    depth: number;
    hidden: string[];
    /** What For you goes by: "all", "liked", "pl:<playlist id>" or "genre:<name>". */
    source: string;
    /** The latest likes moved into a playlist, so that it can be undone. */
    moved: Moved | null;
}

export interface Moved {
    playlist: string;
    liked: Liked[];
    /** Spotify ids of the songs the playlist did not hold before. */
    added: string[];
}

const isCandidate = (v: unknown): v is Candidate => {
    if (typeof v !== 'object' || v === null) return false;
    const c = v as Record<string, unknown>;
    return ['mbid', 'title', 'artist', 'release'].every(k => typeof c[k] === 'string');
};

const isLiked = (v: unknown): v is Liked => {
    if (!isCandidate(v)) return false;
    const l = v as Partial<Liked>;
    return (
        typeof l.art === 'string' &&
        typeof l.at === 'number' &&
        ['string', 'undefined'].includes(typeof l.spotify) &&
        ['string', 'undefined'].includes(typeof l.from)
    );
};

const DEPTHS = [25, 50, 100, 100_000];

const readMoved = (value: unknown): Moved | null => {
    const m = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
    const { playlist, liked, added } = m;
    if (typeof playlist !== 'string' || !Array.isArray(liked) || !Array.isArray(added)) return null;
    return { playlist, liked: liked.filter(isLiked), added: added.filter(id => typeof id === 'string') };
};

/** A restored backup can hold anything, so each part is checked. */
export function loadPrefs(saved: Record<string, unknown> = readRecord(STORAGE_KEY)): Prefs {
    const seeds: Seed[] = [];
    if (Array.isArray(saved['seeds'])) {
        for (const item of saved['seeds'] as unknown[]) {
            const s = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
            const choices = Array.isArray(s['choices']) ? s['choices'].filter(isCandidate) : [];
            const picked = typeof s['picked'] === 'number' && choices[s['picked']] ? s['picked'] : 0;
            if (choices.length && typeof s['id'] === 'string')
                seeds.push({ id: s['id'], choices, picked, check: s['check'] === true });
        }
    }
    const style = Object.keys(STYLES).find(k => k === saved['style']) as Style | undefined;
    const perArtist =
        typeof saved['perArtist'] === 'number' ? Math.min(5, Math.max(1, Math.round(saved['perArtist']))) : 2;
    const hidden = Array.isArray(saved['hidden'])
        ? saved['hidden'].filter((h): h is string => typeof h === 'string')
        : [];
    const niche = typeof saved['niche'] === 'number' && NICHE[saved['niche']] ? saved['niche'] : 0;
    return {
        seeds,
        liked: Array.isArray(saved['liked']) ? saved['liked'].filter(isLiked) : [],
        style: style ?? 'all',
        perArtist,
        discovery: saved['discovery'] !== false,
        niche,
        depth: DEPTHS.find(d => d === saved['depth']) ?? 50,
        hidden,
        source: typeof saved['source'] === 'string' ? saved['source'] : 'all',
        moved: readMoved(saved['moved'])
    };
}

export const savePrefs = (prefs: Prefs): boolean => writeJson(STORAGE_KEY, prefs);

const FOUND_CACHE = 'everything:song-finder:for-you:v1';
const FOUND_URL = '/song-finder/for-you';
const DAY_MS = 24 * 60 * 60 * 1000;
/** What listeners play beside a song changes slowly, but not never. */
const FOUND_FRESH_MS = 3 * DAY_MS;

/** What For you has read, so that the next visit need not ask for it all again. */
export interface Found {
    /** When the oldest of it was read. */
    at: number;
    /** When the first of the samples was picked. */
    sampledAt: number;
    /** The songs picked to go by, by source and how many. Others are picked after a day, for something new. */
    samples: Array<[string, Candidate[]]>;
    /** Each song's match by artist and title; null when it has none. */
    matches: Array<[string, Candidate | null]>;
    /** Similar songs, by style and song. */
    recs: Array<[string, Recommendation[]]>;
    stoodIn: Array<[string, 'all' | 'artists']>;
}

const isRecommendation = (v: unknown): v is Recommendation => {
    if (!isCandidate(v)) return false;
    const r = v as Partial<Recommendation>;
    return typeof r.score === 'number' && typeof r.art === 'string';
};

/** The [key, value] pairs of a saved list whose value can be read; anything else is dropped. */
function pairs<T>(list: unknown, read: (value: unknown) => T | undefined): Array<[string, T]> {
    if (!Array.isArray(list)) return [];
    return (list as unknown[]).flatMap(entry => {
        const [key, value] = Array.isArray(entry) ? (entry as unknown[]) : [];
        const found = read(value);
        return typeof key === 'string' && found !== undefined ? [[key, found] as [string, T]] : [];
    });
}

/** Null when nothing was saved, or it is more than three days old. */
export async function readFound(): Promise<Found | null> {
    const answer = await (await openCache(FOUND_CACHE))?.match(FOUND_URL);
    const saved = (await answer?.json().catch(() => null)) as Record<string, unknown> | null | undefined;
    const at = saved?.['at'];
    if (!saved || typeof at !== 'number' || Date.now() - at > FOUND_FRESH_MS) return null;
    const sampledAt = typeof saved['sampledAt'] === 'number' ? saved['sampledAt'] : at;
    const samples = Date.now() - sampledAt < DAY_MS ? saved['samples'] : [];
    return {
        at,
        sampledAt,
        samples: pairs(samples, v => (Array.isArray(v) ? v.filter(isCandidate) : undefined)),
        matches: pairs(saved['matches'], v => (v === null || isCandidate(v) ? v : undefined)),
        recs: pairs(saved['recs'], v => (Array.isArray(v) ? v.filter(isRecommendation) : undefined)),
        stoodIn: pairs(saved['stoodIn'], v => (v === 'all' || v === 'artists' ? v : undefined))
    };
}

/** Cache Storage, since a few hundred songs are too much for localStorage. */
export async function saveFound(found: Found): Promise<void> {
    const cache = await openCache(FOUND_CACHE);
    // Without room it is read again on the next visit
    await cache?.put(FOUND_URL, new Response(JSON.stringify(found))).catch(() => undefined);
}

export const chosen = (seed: Seed): Candidate => seed.choices[seed.picked] as Candidate;
