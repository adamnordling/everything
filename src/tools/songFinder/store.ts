/** What Song Finder remembers: your songs, the ones you liked, and your choices. */

import { readRecord, removeKey, writeJson, writeText } from '../../core/storage';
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
        source: typeof saved['source'] === 'string' ? saved['source'] : 'all'
    };
}

export const savePrefs = (prefs: Prefs): boolean => writeJson(STORAGE_KEY, prefs);

const FOUND_KEY = 'everything:song-finder:cache:for-you:v1';
const FOUND_FRESH_MS = 24 * 60 * 60 * 1000;
/** localStorage is shared with every other tool, and holds only about 5 MB. */
const FOUND_MAX_CHARS = 2_000_000;

/** What For you last read, so that the next visit need not ask for it all again. */
export interface Found {
    /** The source and how many of its songs were picked. */
    source: string;
    /** The songs picked to go by. */
    seeds: Candidate[];
    /** Similar songs, by style and song. */
    recs: Array<[string, Recommendation[]]>;
    stoodIn: Array<[string, 'all' | 'artists']>;
}

const isRecommendation = (v: unknown): v is Recommendation => {
    if (!isCandidate(v)) return false;
    const r = v as Partial<Recommendation>;
    return typeof r.score === 'number' && typeof r.art === 'string';
};

/** Null when nothing was saved, or it is more than a day old. */
export function readFound(): Found | null {
    const { at, source, seeds, recs, stoodIn } = readRecord(FOUND_KEY);
    if (typeof at !== 'number' || Date.now() - at > FOUND_FRESH_MS || typeof source !== 'string') return null;
    if (!Array.isArray(seeds) || !Array.isArray(recs) || !Array.isArray(stoodIn)) return null;
    return {
        source,
        seeds: seeds.filter(isCandidate),
        recs: (recs as unknown[]).flatMap(entry => {
            const [key, list] = Array.isArray(entry) ? (entry as unknown[]) : [];
            return typeof key === 'string' && Array.isArray(list)
                ? [[key, list.filter(isRecommendation)] as [string, Recommendation[]]]
                : [];
        }),
        stoodIn: (stoodIn as unknown[]).flatMap(entry => {
            const [key, kind] = Array.isArray(entry) ? (entry as unknown[]) : [];
            return typeof key === 'string' && (kind === 'all' || kind === 'artists')
                ? [[key, kind] as [string, 'all' | 'artists']]
                : [];
        })
    };
}

/** Too much to keep is read again on the next visit. */
export function saveFound(found: Found): void {
    const text = JSON.stringify({ ...found, at: Date.now() });
    if (text.length > FOUND_MAX_CHARS) removeKey(FOUND_KEY);
    else writeText(FOUND_KEY, text);
}
export const forgetFound = (): void => {
    removeKey(FOUND_KEY);
};

export const chosen = (seed: Seed): Candidate => seed.choices[seed.picked] as Candidate;
