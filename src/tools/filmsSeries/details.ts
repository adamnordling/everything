/** Everything else the catalogue knows about one title, fetched when it is opened. */

import { readTitles, strings, type Title, type Type } from './catalog';

const DAY_MS = 24 * 3600 * 1000;
/** A page can stay open for days, and by then there may be news. */
const FRESH_MS = DAY_MS / 2;

export interface Episode {
    season: number;
    episode: number;
    /** When it airs. */
    at: number;
}

export interface Season {
    season: number;
    /** One line on when it came out, or is due. */
    about: string;
    episodes: Array<{
        /** NaN when the catalogue does not number it. */
        episode: number;
        name: string;
        /** Null without a date. */
        at: number | null;
    }>;
}

export interface Details {
    /** The title as a list would have it, as a search only tells the name and the year. */
    title: Title | null;
    /** Such as Continuing or Ended. */
    status: string;
    /** Episodes with a date from the last few days on, soonest first. */
    upcoming: Episode[];
    /** Label and text, only for what is known. */
    facts: Array<[string, string]>;
    /** The seasons of a series, first to last. */
    seasons: Season[];
    /** YouTube ids. */
    trailers: string[];
}

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const known = new Map<string, { at: number; details: Promise<Details> }>();

/** One line on a season, from when its episodes air; NaN is an episode without a date. */
function describe(aired: readonly number[], now: number): string {
    const count = `${aired.length} episode${aired.length === 1 ? '' : 's'}`;
    const dated = aired.filter(at => !Number.isNaN(at)).sort((a, b) => a - b);
    if (!dated.length) return `${count}, no date yet`;
    const first = date.format(dated[0]);
    const last = date.format(dated[dated.length - 1]);
    const undated = aired.length - dated.length;
    const out = dated.filter(at => at <= now).length;
    const next = dated.find(at => at > now);
    // A whole season released at once has one date
    const atOnce = first === last && !undated && aired.length > 1;

    if (!out) {
        if (atOnce) return `Whole season out ${first} (${count})`;
        return `Starts ${first}, ${count}${undated || first === last ? '' : `, last one ${last}`}`;
    }
    if (next !== undefined)
        return `Started ${first}. ${out} of ${count} out, next one ${date.format(next)}${undated || date.format(next) === last ? '' : `, last one ${last}`}`;
    if (undated) return `Started ${first}. ${out} of ${count} out, the rest have no date yet`;
    if (atOnce) return `${first}, all ${count} at once`;
    return first === last ? `${first}, ${count}` : `${first} to ${last}, ${count}`;
}

export function readDetails(data: unknown, now: number): Details {
    const meta = (data as { meta?: Record<string, unknown> } | null)?.meta ?? {};
    const text = (key: string): string => (typeof meta[key] === 'string' ? meta[key] : '');
    const released = Date.parse(text('released'));

    const videos = (Array.isArray(meta['videos']) ? meta['videos'] : []) as Array<Record<string, unknown> | null>;
    // Season 0 holds the extras
    const episodes = videos.filter(v => Number(v?.['season']) > 0);
    const airedAt = (v: Record<string, unknown> | null): number =>
        Date.parse(String(v?.['firstAired'] ?? v?.['released']));
    const numberOf = (v: Record<string, unknown> | null): number => Number(v?.['episode'] ?? v?.['number']);
    const bySeason = new Map<number, Season['episodes']>();
    for (const v of episodes) {
        const season = Number(v?.['season']);
        const at = airedAt(v);
        const name = typeof v?.['name'] === 'string' ? v['name'] : '';
        const list = bySeason.get(season) ?? [];
        list.push({ episode: numberOf(v), name, at: Number.isNaN(at) ? null : at });
        bySeason.set(season, list);
    }
    const upcoming = episodes
        .map(v => ({ season: Number(v?.['season']), episode: numberOf(v), at: airedAt(v) }))
        .filter(e => e.episode > 0 && e.at > now - 4 * DAY_MS)
        .sort((a, b) => a.at - b.at)
        .slice(0, 40);

    const facts: Array<[string, string]> = [
        ['Director', strings(meta['director']).join(', ')],
        ['Writers', strings(meta['writer']).join(', ')],
        ['Cast', strings(meta['cast']).join(', ')],
        ['Country', text('country')],
        ['Released', Number.isNaN(released) ? '' : date.format(released)],
        ['Status', text('status')],
        ['Awards', text('awards')]
    ];
    const trailers = (Array.isArray(meta['trailers']) ? meta['trailers'] : []) as Array<{ source?: unknown } | null>;
    return {
        title: readTitles({ metas: [meta] })[0] ?? null,
        status: text('status'),
        upcoming,
        facts: facts.filter(([, value]) => value),
        seasons: [...bySeason]
            .sort(([a], [b]) => a - b)
            .map(([season, list]) => ({
                season,
                about: describe(
                    list.map(e => e.at ?? NaN),
                    now
                ),
                episodes: list.sort((a, b) => a.episode - b.episode)
            })),
        trailers: trailers
            .map(t => t?.source)
            .filter((id): id is string => typeof id === 'string' && /^[\w-]{11}$/.test(id))
            .slice(0, 3)
    };
}

/** A title with what its details add. The ratings from a list stay, as they can be the newer ones. */
export const withDetails = (title: Title, { title: full }: Details): Title =>
    full ? { ...full, rating: title.rating ?? full.rating, tomatoes: title.tomatoes } : title;

/** Kept from the moment it is asked, so that a title fetched ahead is not fetched again when it is opened. */
export function fetchDetails(type: Type, id: string): Promise<Details> {
    const found = known.get(id);
    if (found && Date.now() - found.at < FRESH_MS) return found.details;
    const details = ask(type, id);
    known.set(id, { at: Date.now(), details });
    details.catch(() => known.delete(id));
    return details;
}

async function ask(type: Type, id: string): Promise<Details> {
    const response = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${id}.json`, {
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`${response.status}`);
    return readDetails(await response.json(), Date.now());
}
