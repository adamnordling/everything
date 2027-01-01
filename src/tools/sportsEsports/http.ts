/** Fetching shared by all the sources. Answers are kept, so a new visit is quick. */

import { wait } from '../../core/dom';
import { readJson, writeJson } from '../../core/storage';
import { dropOld, openCache, savedAt, stamped } from '../../core/timedCache';

const STORE = 'everything-sports-esports-v1';
const KEEP_MS = 12 * 3_600_000;
/** Lists of matches can hold one that is being played, so they are asked for again sooner. */
export const SCORES_MS = 10 * 60_000;
/** How often scores that are not live are looked over while the tool stays open. */
export const SCORES_LATE_MS = 30 * 60_000;
const SCORES = /MatchSchedule|getmatchdata|\/events[a-z]*\.php|\/schedule\?|proMatches/;
/** Tables that change with every finished match. */
const TABLES_MS = 60 * 60_000;
const TABLES = /getbltable|lookuptable\.php|\/standings\?|(driver|constructor)standings/;
/** Until then a saved answer is shown at once while a newer one is fetched; older ones are thrown out. */
const DROP_MS = 7 * 86_400_000;

/** TheSportsDB refuses more than about 30 requests a minute. Fetching ahead leaves some of them for the visitor. */
const LIMITED = 'https://www.thesportsdb.com/';
const MINUTE_MOST = 28;
const MINUTE_AHEAD = 26;
/** It has also refused after ten in a few seconds, so they are spread out. */
const BURST_MOST = 8;
const BURST_MS = 10_000;
/** Saved, as the source goes on counting when the page is reloaded or open in two tabs. */
const SENT_KEY = 'everything:sports-esports:sent:v1';
let sent: number[] = [];
/** After a refusal it refuses everything for two minutes. */
const REFUSED_MS = 122_000;
const RETRIES = 2;
let refusedUntil = 0;

/** When the requests of the last minute were sent. */
function recentlySent(): number[] {
    const saved = readJson(SENT_KEY);
    const now = Date.now();
    // Without storage, at least those of this visit count
    return (Array.isArray(saved) ? (saved as unknown[]) : sent).filter(
        (at): at is number => typeof at === 'number' && at <= now && now - at < 60_000
    );
}

/** Addresses that only fetching ahead has asked for so far. */
const ahead = new Set<string>();

/** Waiting for their turn: what the visitor opened last goes first, then what is fetched ahead, in order. */
const line: string[] = [];

function mayGo(url: string): boolean {
    const now = Date.now();
    if (line[0] !== url || now < refusedUntil) return false;
    const recent = recentlySent();
    return (
        recent.filter(at => now - at < BURST_MS).length < BURST_MOST &&
        // Looked up each time, as the visitor may open what was being fetched ahead
        recent.length < (ahead.has(url) ? MINUTE_AHEAD : MINUTE_MOST)
    );
}

/** Waits until the source takes another request. */
async function takeTurn(url: string): Promise<void> {
    if (!url.startsWith(LIMITED)) return;
    if (ahead.has(url)) line.push(url);
    else line.unshift(url);
    while (!mayGo(url)) await wait(100);
    line.shift();
    sent = [...recentlySent(), Date.now()];
    writeJson(SENT_KEY, sent);
}

/** Asks again when TheSportsDB refuses, which a browser may only see as a failed request. */
async function ask(url: string): Promise<Response> {
    for (let left = url.startsWith(LIMITED) ? RETRIES : 0; ; left--) {
        await takeTurn(url);
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
            if (res.status !== 429 || left <= 0) return res;
        } catch (error) {
            const isTimeout = error instanceof DOMException && error.name === 'TimeoutError';
            if (left <= 0 || !navigator.onLine || isTimeout) throw error;
        }
        // The others wait it out too: asking meanwhile only gets more refusals
        refusedUntil = Date.now() + REFUSED_MS;
    }
}

/** Requests under way, so that two parts asking for the same thing send one. */
const pending = new Map<string, Promise<string>>();
/** Set by Refresh: answers saved before it are asked for again. */
let forgottenAt = 0;
let opened: Promise<Cache | undefined> | undefined;
/** Off while leagues are fetched ahead: their saved answers need no update until someone opens them. */
let updating = true;
const updates = new Set<string>();
let isChanged = false;
let onUpdate = (): void => undefined;

export const setUpdating = (on: boolean): void => {
    updating = on;
};

/** `run` is called when newer answers have replaced the saved ones that were handed out. */
export const whenUpdated = (run: () => void): void => {
    onUpdate = run;
};

/** Up to which age an answer is used without asking for a newer one. */
function freshFor(url: string): number {
    // A minute less than the page waits, so that its next look really asks again
    if (SCORES.test(url)) return SCORES_MS - 60_000;
    return TABLES.test(url) ? TABLES_MS : KEEP_MS;
}

async function open(): Promise<Cache | undefined> {
    const store = await openCache(STORE);
    if (store) void dropOld(store, DROP_MS).catch(() => undefined);
    return store;
}

async function download(url: string, store: Cache | undefined): Promise<{ body: string; isSaved: boolean }> {
    const res = await ask(url);
    if (!res.ok) throw new Error(String(res.status));
    const body = await res.text();
    // Some refusals arrive as a success holding an error, which must not be kept
    if (/^\s*\{\s*"error"/.test(body)) throw new Error('The source refused');
    let isSaved = false;
    try {
        if (store) {
            await store.put(url, stamped(body));
            isSaved = true;
        }
    } catch {
        // Storage is full: the answer is used without being kept
    }
    return { body, isSaved };
}

/** Fetches a newer answer in the background; the saved one stays when that fails. */
function update(url: string, store: Cache | undefined, old: string): void {
    if (updates.has(url)) return;
    updates.add(url);
    void download(url, store)
        .then(({ body, isSaved }) => {
            // Unsaved, a redraw would only find the old answer and ask again
            if (isSaved && body !== old) isChanged = true;
        })
        .catch(() => undefined)
        .finally(() => {
            updates.delete(url);
            if (updates.size || !isChanged) return;
            isChanged = false;
            onUpdate();
        });
}

async function load(url: string): Promise<string> {
    const mayUpdate = updating;
    const store = await (opened ??= open());
    const hit = await store?.match(url);
    const at = savedAt(hit);
    const age = Date.now() - at;
    if (hit && at > forgottenAt && age < DROP_MS) {
        const saved = await hit.text();
        if (mayUpdate && age >= freshFor(url)) update(url, store, saved);
        return saved;
    }
    try {
        return (await download(url, store)).body;
    } catch (error) {
        // An old answer beats none
        if (hit && age <= DROP_MS) return hit.text();
        throw error;
    }
}

export function getText(url: string): Promise<string> {
    const running = pending.get(url);
    if (updating) {
        ahead.delete(url);
        const place = line.indexOf(url);
        if (place > 0) line.unshift(...line.splice(place, 1));
    } else if (!running) ahead.add(url);
    if (running) return running;
    const request = load(url).finally(() => {
        pending.delete(url);
        ahead.delete(url);
    });
    pending.set(url, request);
    return request;
}

export const getJson = async <T>(url: string): Promise<T> => JSON.parse(await getText(url)) as T;

export const forget = (): void => {
    forgottenAt = Date.now();
};

/** In UTC, which is how the sources date their matches. */
export const day = (daysFromNow: number): string =>
    new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

/** The year a season that starts after the summer is named after. */
export const season = (): number => new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);
