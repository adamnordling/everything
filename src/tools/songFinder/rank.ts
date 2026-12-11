// Combines each liked song's "people also play" list into one ranking.
import { type Candidate, type Recommendation, type SimilarArtist, leadArtist, normalise } from './api';

export interface Pick {
    /** The liked song these came from. */
    seed: Candidate;
    recs: Recommendation[];
}

export interface Ranked extends Recommendation {
    /** How many of your songs lead to it. */
    hits: number;
    because: string[];
}

export interface RankOptions {
    /** Leave out artists that are already on your list. */
    discovery: boolean;
    /** Most songs from any one artist. */
    perArtist: number;
    hidden: Set<string>;
    /** Plays per song, and how strongly to divide a song's score by them (0 = ignore). */
    popularity: Map<string, number>;
    exponent: number;
}

const songKey = (c: Candidate): string => `${leadArtist(c.artist)}|${normalise(c.title)}`;

/**
 * Each liked song's list is scaled so its best match counts 1, then the lists are added:
 * a song several of yours point to beats one that is only very close to a single song.
 */
export function rank(picks: Pick[], options: RankOptions): Ranked[] {
    const owned = new Set(picks.map(p => songKey(p.seed)));
    const ownedArtists = new Set(picks.map(p => leadArtist(p.seed.artist)));
    const byKey = new Map<string, Ranked>();

    for (const { seed, recs } of picks) {
        const top = Math.max(1, ...recs.map(r => r.score));
        for (const rec of recs) {
            const key = songKey(rec);
            if (owned.has(key) || options.hidden.has(rec.mbid)) continue;
            if (options.discovery && ownedArtists.has(leadArtist(rec.artist))) continue;
            // Only songs whose popularity is known can be judged niche
            if (options.exponent > 0 && !options.popularity.has(rec.mbid)) continue;
            const weight = rec.score / top;
            const found = byKey.get(key);
            if (found) {
                found.score += weight;
                found.hits++;
                if (!found.because.includes(seed.title)) found.because.push(seed.title);
                if (!found.art && rec.art) found.art = rec.art;
            } else {
                byKey.set(key, { ...rec, score: weight, hits: 1, because: [seed.title] });
            }
        }
    }

    const counts = new Map<string, number>();
    const adjusted = (r: Ranked): number => r.score / (1 + (options.popularity.get(r.mbid) ?? 0)) ** options.exponent;
    return [...byKey.values()]
        .sort((a, b) => adjusted(b) - adjusted(a))
        .filter(rec => {
            const artist = leadArtist(rec.artist);
            const n = counts.get(artist) ?? 0;
            counts.set(artist, n + 1);
            return n < options.perArtist;
        });
}

/** Artists that several of your songs' artists point to, leaving out the ones you already named. */
export function rankArtists(lists: SimilarArtist[][], known: Candidate[]): SimilarArtist[] {
    const skip = new Set(known.map(c => leadArtist(c.artist)));
    const byName = new Map<string, SimilarArtist>();
    for (const list of lists) {
        const top = Math.max(1, ...list.map(a => a.score));
        for (const artist of list) {
            const key = normalise(artist.name);
            if (skip.has(key)) continue;
            const found = byName.get(key);
            if (found) found.score += artist.score / top;
            else byName.set(key, { ...artist, score: artist.score / top });
        }
    }
    return [...byName.values()].sort((a, b) => b.score - a.score).slice(0, 14);
}
