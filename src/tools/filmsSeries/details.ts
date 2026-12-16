/** Everything else the catalogue knows about one title, fetched when it is opened. */

import { strings, type Type } from './catalog';

export interface Details {
    /** Label and text, only for what is known. */
    facts: Array<[string, string]>;
    /** When each season of a series came out, or is due. */
    seasons: Array<[string, string]>;
    /** YouTube ids. */
    trailers: string[];
}

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const known = new Map<string, Details>();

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

export async function fetchDetails(type: Type, id: string): Promise<Details> {
    const found = known.get(id);
    if (found) return found;
    const response = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${id}.json`, {
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`${response.status}`);
    const details = readDetails(await response.json(), Date.now());
    known.set(id, details);
    return details;
}
