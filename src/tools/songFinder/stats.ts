/** Your own listening numbers, worked out in the browser from Spotify's data download. */

import { readRecord, writeJson } from '../../core/storage';

export const STATS_KEY = 'everything:song-finder:stats:v1';
const TOP = 10;

export interface Summary {
    hours: number;
    plays: number;
    skips: number;
    artists: number;
    songs: number;
    topArtists: Array<[string, number]>;
    /** Title, artist and plays. */
    topSongs: Array<[string, string, number]>;
    /** Hours listened in each hour of the day. */
    clock: number[];
}

/** By year, and "all". */
export type Stats = Record<string, Summary>;

interface Tally {
    ms: number;
    plays: number;
    skips: number;
    artists: Map<string, number>;
    songs: Map<string, number>;
    clock: number[];
}

const empty = (): Tally => ({
    ms: 0,
    plays: 0,
    skips: 0,
    artists: new Map(),
    songs: new Map(),
    clock: new Array<number>(24).fill(0)
});

const count = (map: Map<string, number>, key: string): void => {
    map.set(key, (map.get(key) ?? 0) + 1);
};

const top = (map: Map<string, number>): Array<[string, number]> => [...map].sort((a, b) => b[1] - a[1]).slice(0, TOP);

/** Null when none of the entries is a play of a song. */
export function computeStats(entries: readonly unknown[]): Stats | null {
    const tallies = new Map<string, Tally>();
    for (const entry of entries) {
        if (typeof entry !== 'object' || entry === null) continue;
        const p = entry as Record<string, unknown>;
        const track = p['master_metadata_track_name'] ?? p['trackName'];
        const artist = p['master_metadata_album_artist_name'] ?? p['artistName'];
        const ms = p['ms_played'] ?? p['msPlayed'];
        if (typeof track !== 'string' || typeof artist !== 'string' || typeof ms !== 'number') continue;
        // The full history says "ts", the shorter one "endTime" without a zone; both are UTC
        const full = p['ts'];
        const short = p['endTime'];
        const at = new Date(
            typeof full === 'string' ? full : typeof short === 'string' ? `${short.replace(' ', 'T')}Z` : NaN
        );
        if (Number.isNaN(at.getTime())) continue;
        for (const key of ['all', String(at.getFullYear())]) {
            const tally = tallies.get(key) ?? empty();
            tallies.set(key, tally);
            tally.ms += ms;
            tally.clock[at.getHours()] = (tally.clock[at.getHours()] ?? 0) + ms;
            // Under half a minute counts as skipped, as it does for Spotify
            if (ms < 30000) {
                tally.skips++;
                continue;
            }
            tally.plays++;
            count(tally.artists, artist);
            count(tally.songs, `${track}\u0000${artist}`);
        }
    }
    if (!tallies.size) return null;
    const hours = (ms: number): number => Math.round(ms / 360000) / 10;
    return Object.fromEntries(
        [...tallies].map(([key, t]): [string, Summary] => [
            key,
            {
                hours: hours(t.ms),
                plays: t.plays,
                skips: t.skips,
                artists: t.artists.size,
                songs: t.songs.size,
                topArtists: top(t.artists),
                topSongs: top(t.songs).map(([song, plays]): [string, string, number] => {
                    const [title = '', artist = ''] = song.split('\u0000');
                    return [title, artist, plays];
                }),
                clock: t.clock.map(hours)
            }
        ])
    );
}

export function readStats(): Stats | null {
    const saved = readRecord(STATS_KEY) as Stats;
    const whole = (s: Summary | undefined): boolean =>
        !!s && Array.isArray(s.topArtists) && Array.isArray(s.topSongs) && Array.isArray(s.clock);
    return whole(saved['all']) && Object.values(saved).every(whole) ? saved : null;
}

export const writeStats = (stats: Stats): boolean => writeJson(STATS_KEY, stats);
