/** What Song Finder remembers: your songs, the ones you liked, and your choices. */

import { readRecord, writeJson } from '../../core/storage';
import { type Candidate, type Style, NICHE, STYLES } from './api';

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
        hidden,
        source: typeof saved['source'] === 'string' ? saved['source'] : 'all'
    };
}

export const savePrefs = (prefs: Prefs): boolean => writeJson(STORAGE_KEY, prefs);

export const chosen = (seed: Seed): Candidate => seed.choices[seed.picked] as Candidate;
