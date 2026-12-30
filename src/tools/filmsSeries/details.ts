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

export interface Details {
    /** The title as a list would have it, as a search only tells the name and the year. */
    title: Title | null;
    /** Such as Continuing or Ended. */
    status: string;
    /** Episodes with a date from the last few days on, soonest first. */
    upcoming: Episode[];
    /** Label and text, only for what is known. */
    facts: Array<[string, string]>;
    /** When each season of a series came out, or is due. */
    seasons: Array<[string, string]>;
    /** YouTube ids. */
    trailers: string[];
}

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const known = new Map<string, { at: number; details: Details }>();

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
    const bySeason = new Map<number, number[]>();
    for (const v of episodes) {
        const season = Number(v?.['season']);
        bySeason.set(season, [...(bySeason.get(season) ?? []), airedAt(v)]);
    }
    const next = episodes
        .map(airedAt)
        .filter(at => at > now)
        .sort((a, b) => a - b)[0];
    const upcoming = episodes
        .map(v => ({
            season: Number(v?.['season']),
            episode: Number(v?.['episode'] ?? v?.['number']),
            at: airedAt(v)
        }))
        .filter(e => e.episode > 0 && e.at > now - 4 * DAY_MS)
        .sort((a, b) => a.at - b.at)
        .slice(0, 40);

    const facts: Array<[string, string]> = [
        ['Director', strings(meta['director']).join(', ')],
        ['Writers', strings(meta['writer']).join(', ')],
        ['Cast', strings(meta['cast']).join(', ')],
        ['Country', text('country')],
        ['Released', Number.isNaN(released) ? '' : date.format(released)],
        ['Next episode', next === undefined ? '' : date.format(next)],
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
            .map(([season, aired]) => [`Season ${season}`, describe(aired, now)]),
        trailers: trailers
            .map(t => t?.source)
            .filter((id): id is string => typeof id === 'string' && /^[\w-]{11}$/.test(id))
            .slice(0, 3)
    };
}

/** A title with what its details add. The rating from a list stays, as it can be the newer one. */
export const withDetails = (title: Title, { title: full }: Details): Title =>
    full ? { ...full, rating: title.rating ?? full.rating } : title;

export async function fetchDetails(type: Type, id: string): Promise<Details> {
    const found = known.get(id);
    if (found && Date.now() - found.at < FRESH_MS) return found.details;
    const response = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${id}.json`, {
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`${response.status}`);
    const details = readDetails(await response.json(), Date.now());
    known.set(id, { at: Date.now(), details });
    return details;
}
