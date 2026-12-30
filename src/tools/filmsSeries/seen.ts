/** What the reader has seen and thought of it, and what that says they may like. */

import { readList, writeJson } from '../../core/storage';
import { strings, type Title, type Type } from './catalog';

export const SEEN_KEY = 'everything:films-series:seen:v1';

export interface Seen extends Title {
    type: Type;
    /** The reader's own rating, 1 to 5. */
    mine: number;
    at: number;
}

/** A saved title; null for one that is not whole, as a restored backup can hold anything. */
export function storedTitle(s: Record<string, unknown>): Title | null {
    const { id, name } = s;
    if (typeof id !== 'string' || !/^tt\d+$/.test(id) || typeof name !== 'string') return null;
    return {
        id,
        name,
        years: typeof s['years'] === 'string' ? s['years'] : '',
        rating: typeof s['rating'] === 'number' ? s['rating'] : null,
        released: typeof s['released'] === 'number' ? s['released'] : null,
        genres: strings(s['genres']),
        people: strings(s['people']),
        directors: strings(s['directors']),
        plot: typeof s['plot'] === 'string' ? s['plot'] : '',
        runtime: typeof s['runtime'] === 'string' ? s['runtime'] : ''
    };
}

export function readSeen(list: readonly object[] = readList(SEEN_KEY)): Seen[] {
    return (list as Array<Record<string, unknown>>).flatMap(s => {
        const title = storedTitle(s);
        const { type, mine, at } = s;
        if (!title || (type !== 'movie' && type !== 'series')) return [];
        if (![1, 2, 3, 4, 5].includes(mine as number)) return [];
        return [{ ...title, type, mine: mine as number, at: typeof at === 'number' ? at : 0 }];
    });
}

/** False when the browser could not save it. */
export const writeSeen = (seen: readonly Seen[]): boolean => writeJson(SEEN_KEY, seen);

/**
 * Completes what was saved with fewer genres than are known now: a title rated straight from a search, or one from
 * before anime was a genre. Null when there is nothing to change.
 */
export function completeSeen(seen: readonly Seen[], titles: readonly Title[]): Seen[] | null {
    const known = new Map(titles.map(t => [t.id, t]));
    let changed = false;
    const list = seen.map(s => {
        const full = known.get(s.id);
        if (!full || full.genres.length <= s.genres.length) return s;
        changed = true;
        return { ...s, ...full, rating: full.rating ?? s.rating };
    });
    return changed ? list : null;
}

/** How far above or below a middling 3 each genre or person has been rated, held back while there is little to go on. */
function liking(seen: readonly Seen[], of: (s: Seen) => string[], doubt: number): (name: string) => number {
    const sums = new Map<string, { sum: number; count: number }>();
    for (const s of seen) {
        for (const name of of(s)) {
            const old = sums.get(name) ?? { sum: 0, count: 0 };
            sums.set(name, { sum: old.sum + s.mine - 3, count: old.count + 1 });
        }
    }
    return name => {
        const found = sums.get(name);
        return found ? found.sum / (found.count + doubt) : 0;
    };
}

/**
 * Unseen titles that share genres, directors or actors with what was rated highly, best match first.
 * A good IMDb rating helps, but never brings in something the reader's own ratings do not point to.
 */
export function recommend(titles: readonly Title[], seen: readonly Seen[]): Title[] {
    const genre = liking(seen, s => s.genres, 2);
    const person = liking(seen, s => s.people, 1);
    const watched = new Set(seen.map(s => s.id));
    return titles
        .flatMap(title => {
            if (watched.has(title.id) || title.rating === null) return [];
            const genres = title.genres.reduce((sum, g) => sum + genre(g), 0) / (title.genres.length || 1);
            const taste = genres + title.people.reduce((sum, p) => sum + person(p), 0);
            return taste > 0 ? [{ title, score: taste * 2 + (title.rating - 6.5) * 0.5 }] : [];
        })
        .sort((a, b) => b.score - a.score)
        .map(match => match.title);
}
