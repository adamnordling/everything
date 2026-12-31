/**
 * Rotten Tomatoes scores from Wikidata, as Rotten Tomatoes itself has no free API. It knows most films that people
 * look for, but few series.
 */

import { readRecord, writeJson } from '../../core/storage';
import type { Title } from './catalog';

const API = 'https://query.wikidata.org/sparql';
const SCORES_KEY = 'everything:films-series:tomatoes:v1';
const DAY_MS = 24 * 3600 * 1000;
/** Wikidata turns away those who ask too much, and wants to be left alone this long. */
const PAUSE_MS = 2 * 60 * 1000;

/** Of each title the score of the critics; the qualifiers tell it from that of the audience. */
const query = (ids: readonly string[]): string => `SELECT ?id ?score ?at WHERE {
VALUES ?id { ${ids.map(id => `"${id}"`).join(' ')} }
?film wdt:P345 ?id ; p:P444 ?review .
?review ps:P444 ?score ; pq:P447 wd:Q105584 .
OPTIONAL { ?review pq:P459 ?method }
OPTIONAL { ?review pq:P585 ?at }
FILTER(!BOUND(?method) || ?method = wd:Q108403393)
}`;

/** Percent by IMDb id. Of several for one title, the latest counts. */
export function readTomatoes(data: unknown): Map<string, number> {
    const rows = (data as { results?: { bindings?: unknown } } | null)?.results?.bindings;
    const scores = new Map<string, { score: number; at: string }>();
    for (const row of (Array.isArray(rows) ? rows : []) as Array<Record<string, { value?: unknown }> | null>) {
        const id = String(row?.['id']?.value);
        // The average grade, such as 8.0/10, is among them too
        const score = Number(/^(\d{1,3})\s?%$/.exec(String(row?.['score']?.value))?.[1] ?? NaN);
        const date = row?.['at']?.value;
        const at = typeof date === 'string' ? date : '';
        if (score <= 100 && at >= (scores.get(id)?.at ?? '')) scores.set(id, { score, at });
    }
    return new Map([...scores].map(([id, { score }]) => [id, score]));
}

/** What Wikidata said of a title: its score, or null for none, and when it was asked. */
type Known = [score: number | null, at: number];

let saved: Map<string, Known> | undefined;

/** The answers of the past week; that there is no score is only believed for a day. */
function known(): Map<string, Known> {
    if (saved) return saved;
    const entries = Object.entries(readRecord(SCORES_KEY)) as Array<[string, Partial<Known> | null]>;
    saved = new Map(
        entries.flatMap(([id, entry]): Array<[string, Known]> => {
            const score = entry?.[0];
            const at = entry?.[1];
            if (typeof at !== 'number' || (typeof score !== 'number' && score !== null)) return [];
            return Date.now() - at < (score === null ? DAY_MS : 7 * DAY_MS) ? [[id, [score, at]]] : [];
        })
    );
    return saved;
}

/** With the scores known so far. */
export const addTomatoes = (titles: readonly Title[]): Title[] =>
    titles.map(title => ({ ...title, tomatoes: known().get(title.id)?.[0] ?? title.tomatoes }));

const waiting = new Set<string>();
let last: Promise<void> = Promise.resolve();
let pausedUntil = 0;

/** Asks for all that wait in one go. What fails is not saved, so that the next list that has it asks again. */
async function askWaiting(): Promise<void> {
    const ids = [...waiting].filter(id => !known().has(id));
    waiting.clear();
    if (!ids.length || Date.now() < pausedUntil) return;
    try {
        const response = await fetch(API, {
            method: 'POST',
            // In the body, as hundreds of ids do not fit in an address
            body: new URLSearchParams({ format: 'json', query: query(ids) }),
            signal: AbortSignal.timeout(30000)
        });
        if (response.status === 429) pausedUntil = Date.now() + PAUSE_MS;
        if (!response.ok) return;
        const scores = readTomatoes(await response.json());
        for (const id of ids) known().set(id, [scores.get(id) ?? null, Date.now()]);
        writeJson(SCORES_KEY, Object.fromEntries(known()));
    } catch {
        // The lists are still worth showing without them
    }
}

/**
 * Fetches the scores not known yet, for `addTomatoes`. One request at a time: lists that come in meanwhile share the
 * next one. True when there was anything to ask about; never fails.
 */
export async function fetchTomatoes(titles: readonly Title[]): Promise<boolean> {
    const missing = titles.filter(t => !known().has(t.id));
    if (!missing.length) return false;
    for (const { id } of missing) waiting.add(id);
    last = last.then(askWaiting);
    await last;
    return true;
}
