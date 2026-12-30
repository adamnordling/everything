/**
 * Titles and IMDb ratings from Cinemeta, the free catalogue behind Stremio, with the ratings it has not caught up on
 * from Agregarr. Neither needs a key or promises anything.
 */

export type Type = 'movie' | 'series';

export interface Title {
    id: string;
    name: string;
    years: string;
    rating: number | null;
    /** The score on Rotten Tomatoes, in percent. */
    tomatoes: number | null;
    released: number | null;
    genres: string[];
    /** Directors and leading actors. */
    people: string[];
    directors: string[];
    plot: string;
    runtime: string;
}

const API = 'https://v3-cinemeta.strem.io/catalog/';
const RATINGS_API = 'https://api.agregarr.org/api/ratings';
/** The most ids it answers for at a time. */
const RATINGS_PAGE = 100;
/** The catalogue answers 50 titles at a time. */
const PAGE = 50;
/** How many of those are fetched at a time, and again for each "Load more". */
const BATCH = 4;
const NEW_FOR = 365 * 24 * 3600 * 1000;

export const strings = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter(v => typeof v === 'string') : [];

/** Anime is animation made in Japan first of all; many Western films were only partly drawn there. */
function genresOf(meta: Record<string, unknown> | null): string[] {
    const genres = strings(meta?.['genres'] ?? meta?.['genre']);
    const isAnime = genres.includes('Animation') && String(meta?.['country']).startsWith('Japan');
    return isAnime ? [...genres, 'Anime'] : genres;
}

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
        const people = [...strings(m?.['director']), ...strings(m?.['cast']).slice(0, 4)];
        return [
            {
                id,
                name,
                years: typeof m?.['releaseInfo'] === 'string' ? m['releaseInfo'].replace(/–$/, '') : '',
                rating: rating > 0 ? rating : null,
                tomatoes: null,
                released: Number.isNaN(released) ? null : released,
                genres: genresOf(m),
                people: [...new Set(people)],
                directors: strings(m?.['director']),
                plot: typeof m?.['description'] === 'string' ? m['description'] : '',
                runtime: typeof m?.['runtime'] === 'string' ? m['runtime'] : ''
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

/** Gives the titles that lack a rating the one in the answer, if it has one. */
export function addRatings(titles: readonly Title[], data: unknown): Title[] {
    const entries = (Array.isArray(data) ? data : []) as Array<{ imdbId?: unknown; rating?: unknown } | null>;
    const ratings = new Map(entries.map(e => [e?.imdbId, Number(e?.rating)]));
    return titles.map(title => {
        const rating = ratings.get(title.id) ?? 0;
        return title.rating === null && rating > 0 ? { ...title, rating } : title;
    });
}

async function askRatings(ids: readonly string[]): Promise<unknown> {
    const response = await fetch(`${RATINGS_API}?${ids.map(id => `id=${id}`).join('&')}`, {
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`${response.status}`);
    return response.json();
}

/** New titles often have a rating on IMDb long before the catalogue does. Not complete when some could not be asked. */
export async function fillRatings({ titles, complete }: List): Promise<List> {
    const ids = titles.filter(t => t.rating === null).map(t => t.id);
    const pages = Array.from({ length: Math.ceil(ids.length / RATINGS_PAGE) }, (_, i) =>
        ids.slice(i * RATINGS_PAGE, (i + 1) * RATINGS_PAGE)
    );
    // Asked twice before giving up; the list is still worth showing without them
    const answers = await Promise.allSettled(pages.map(page => askRatings(page).catch(() => askRatings(page))));
    return {
        titles: answers
            .flatMap(a => (a.status === 'fulfilled' ? [a.value] : []))
            .reduce<Title[]>((rated, answer) => addRatings(rated, answer), titles),
        complete: complete && answers.every(a => a.status === 'fulfilled')
    };
}

export interface List {
    /** Still without Rotten Tomatoes scores, and some of the new ones lack a rating that `fillRatings` knows. */
    titles: Title[];
    /** False when a page or its ratings failed, so that the gap is not kept. */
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

/** Of one genre, or of all with none given. The catalogue does not list Anime as one, but it knows it. */
export function fetchPopular(type: Type, batch: number, genre = ''): Promise<List> {
    return fetchPages(paged(`${type}/top${genre && `/genre=${genre}`}`, batch));
}

/** By name, best match first. It forgives typos and knows the names in other languages. */
export function fetchSearch(type: Type, name: string): Promise<List> {
    return fetchPages([`${type}/top/search=${encodeURIComponent(name)}.json`]);
}

export function fetchRecent(type: Type, batch: number): Promise<List> {
    const today = new Date();
    const year = today.getFullYear();
    // Early in a year, most of what is new still belongs to the one before
    const years = today.getMonth() < 3 ? [year, year - 1] : [year];
    return fetchPages(years.flatMap(y => paged(`${type}/year/genre=${y}`, batch)));
}
