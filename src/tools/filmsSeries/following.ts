/** The series someone follows and what comes next in them, for Films & Series and for the dashboard. */

import { pool } from '../../core/pool';
import { readList, writeJson } from '../../core/storage';
import type { Title } from './catalog';
import { fetchDetails, withDetails, type Episode } from './details';
import { storedTitle } from './seen';

const FOLLOWING_KEY = 'everything:films-series:following:v1';
const DAY_MS = 24 * 3600 * 1000;

export interface Followed extends Title {
    status: string;
    upcoming: Episode[];
    /** When the catalogue was last asked; 0 when it has not been yet. */
    checked: number;
}

export interface Next {
    /** "Season 3 premiere" or "S3 E4". */
    what: string;
    at: number;
    /** Calendar days from today; below zero for what is already out. */
    days: number;
}

export function readFollowing(list: readonly object[] = readList(FOLLOWING_KEY)): Followed[] {
    return (list as Array<Record<string, unknown>>).flatMap(f => {
        const title = storedTitle(f);
        if (!title) return [];
        const { status, upcoming, checked } = f;
        const episodes = (Array.isArray(upcoming) ? upcoming : []) as Array<Partial<Episode> | null>;
        return [
            {
                ...title,
                status: typeof status === 'string' ? status : '',
                upcoming: episodes.filter((e): e is Episode =>
                    [e?.season, e?.episode, e?.at].every(value => Number.isFinite(value))
                ),
                checked: typeof checked === 'number' ? checked : 0
            }
        ];
    });
}

/** False when the browser could not save it. */
export const writeFollowing = (list: readonly Followed[]): boolean => writeJson(FOLLOWING_KEY, list);

const midnight = (at: number): number => new Date(at).setHours(0, 0, 0, 0);

/** What came out in the past two days, or else what comes first. */
export function nextOf({ upcoming }: Followed, now: number): Next | null {
    const dated = upcoming
        // Rounded, as the day the clocks change is 23 or 25 hours long
        .map(e => ({ ...e, days: Math.round((midnight(e.at) - midnight(now)) / DAY_MS) }))
        .sort((a, b) => a.at - b.at);
    const found = dated.filter(e => e.days <= 0 && e.days >= -2).at(-1) ?? dated.find(e => e.days > 0);
    if (!found) return null;
    const { season, at, days } = found;
    // Several can come out on one day
    const numbers = dated.filter(e => e.season === season && e.days === days).map(e => e.episode);
    const first = Math.min(...numbers);
    const last = Math.max(...numbers);
    const what = first === 1 ? `Season ${season} premiere` : `S${season} E${first}${last > first ? `–${last}` : ''}`;
    return { what, at, days };
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function whenText({ at, days }: Next): string {
    if (days < 2) return relative.format(days, 'day');
    if (days <= 14) return `${shortDate.format(at)}, in ${days} days`;
    return (days > 180 ? longDate : shortDate).format(at);
}

/** What comes next and when, or why there is nothing to tell. */
export function nextLine(series: Followed, now: number): string {
    const next = nextOf(series, now);
    if (next) return `${next.what} · ${whenText(next)}`;
    if (!series.checked) return 'Looking for dates…';
    return /^(ended|cancell?ed)$/i.test(series.status) ? 'Ended' : 'No date yet';
}

/** What comes soonest first, then the ones without a date by name. */
export function bySoonest(list: readonly Followed[], now: number): Followed[] {
    const at = new Map(list.map(f => [f.id, nextOf(f, now)?.at ?? Infinity]));
    const order = (f: Followed): number => at.get(f.id) ?? Infinity;
    return [...list].sort((a, b) => (order(a) === order(b) ? a.name.localeCompare(b.name) : order(a) - order(b)));
}

/** Asks about those not checked for a day. True when there was any news to save. */
async function refresh(): Promise<boolean> {
    const stale = readFollowing().filter(f => Date.now() - f.checked > DAY_MS);
    const news = new Map<string, Followed>();
    await pool(stale, 3, async series => {
        try {
            const details = await fetchDetails('series', series.id);
            const { status, upcoming } = details;
            news.set(series.id, { ...withDetails(series, details), status, upcoming, checked: Date.now() });
        } catch {
            // What is known stays, and it is asked about again next time
        }
    });
    if (!news.size) return false;
    // Read again, as one may have been added or dropped meanwhile
    return writeFollowing(readFollowing().map(f => news.get(f.id) ?? f));
}

let last: Promise<boolean> = Promise.resolve(false);

/** One after another, so that two calls at once do not ask the same twice. */
export function refreshFollowing(): Promise<boolean> {
    last = last.then(refresh);
    return last;
}
