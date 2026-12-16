/** Titles and IMDb ratings from Cinemeta, the free catalogue behind Stremio. It needs no key and promises nothing. */

export type Type = 'movie' | 'series';

export interface Title {
    id: string;
    name: string;
    years: string;
    rating: number | null;
    released: number | null;
    genres: string[];
}

const API = 'https://v3-cinemeta.strem.io/catalog/';
/** The catalogue answers 50 titles at a time. */
const PAGE = 50;
/** How many of those are fetched at a time, and again for each "Load more". */
const BATCH = 4;
const NEW_FOR = 365 * 24 * 3600 * 1000;

/** Keeps the entries of an answer that have an IMDb id and a name. */
export function readTitles(data: unknown): Title[] {
    const metas = (data as { metas?: unknown } | null)?.metas;
    if (!Array.isArray(metas)) return [];
    return (metas as Array<Record<string, unknown> | null>).flatMap(m => {
        const id = m?.['id'];
        const name = m?.['name'];
        // The id ends up in addresses, so nothing but an IMDb one is let through
        if (typeof id !== 'string' || !/^tt\d+$/.test(id) || typeof name !== 'string') return [];
        const rating = Number(m?.['imdbRating']);
        const released = Date.parse(String(m?.['released']));
        const genres = m?.['genres'] ?? m?.['genre'];
        return [
            {
                id,
                name,
                years: typeof m?.['releaseInfo'] === 'string' ? m['releaseInfo'].replace(/–$/, '') : '',
                rating: rating > 0 ? rating : null,
                released: Number.isNaN(released) ? null : released,
                genres: Array.isArray(genres) ? genres.filter(g => typeof g === 'string') : []
            }
        ];
    });
}

/** Released within the past year, newest first. */
export function newest(titles: readonly Title[], now: number): Title[] {
    return titles
        .filter(t => t.released !== null && t.released <= now && t.released > now - NEW_FOR)
        .sort((a, b) => (b.released ?? 0) - (a.released ?? 0));
}

/** Highest IMDb rating first; titles without one are left out. */
export function topRated(titles: readonly Title[]): Title[] {
    return titles.filter(t => t.rating !== null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
}

export interface List {
    titles: Title[];
    /** False when a page failed, so that the gap is not kept. */
    complete: boolean;
}

async function fetchPages(paths: readonly string[]): Promise<List> {
    const pages = await Promise.allSettled(
        paths.map(async path => {
            const response = await fetch(API + path, { signal: AbortSignal.timeout(20000) });
            if (!response.ok) throw new Error(`${response.status}`);
            return readTitles(await response.json());
        })
    );
    // No titles from an answered page only means the list has ended
    if (pages.every(page => page.status === 'rejected')) throw new Error('unreachable');
    const titles = pages.flatMap(page => (page.status === 'fulfilled' ? page.value : []));
    return {
        titles: [...new Map(titles.map(t => [t.id, t])).values()],
        complete: pages.every(page => page.status === 'fulfilled')
    };
}

const paged = (base: string, batch: number): string[] =>
    Array.from({ length: BATCH }, (_, i) => {
        const skip = (batch * BATCH + i) * PAGE;
        return `${base}${skip ? `${base.includes('=') ? '&' : '/'}skip=${skip}` : ''}.json`;
    });

export function fetchPopular(type: Type, batch: number): Promise<List> {
    return fetchPages(paged(`${type}/top`, batch));
}

export function fetchRecent(type: Type, batch: number): Promise<List> {
    const today = new Date();
    const year = today.getFullYear();
    // Early in a year, most of what is new still belongs to the one before
    const years = today.getMonth() < 3 ? [year, year - 1] : [year];
    return fetchPages(years.flatMap(y => paged(`${type}/year/genre=${y}`, batch)));
}
