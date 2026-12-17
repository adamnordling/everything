/** Your imported playlists: keeping them, ordering them and picking the songs to go by. */

import { readList, writeJson } from '../../core/storage';
import type { Playlist, Track } from './parse';

export const PLAYLISTS_KEY = 'everything:song-finder:playlists:v1';

export type Order = 'new' | 'updated' | 'name' | 'size' | 'mine';

const isTrack = (v: unknown): v is Track => {
    const t = v as Partial<Track> | null;
    return !!t && [t.title, t.artist, t.album, t.spotify].every(x => typeof x === 'string');
};

/** A restored backup can hold anything, so only whole playlists are let through. */
export function readPlaylists(list: readonly object[] = readList(PLAYLISTS_KEY)): Playlist[] {
    return (list as Array<Partial<Playlist>>).flatMap(p => {
        const { id, name, created, updated, tracks } = p;
        if (typeof id !== 'string' || typeof name !== 'string' || !Array.isArray(tracks)) return [];
        if (typeof created !== 'number' || typeof updated !== 'number') return [];
        return [{ id, name, created, updated, tracks: tracks.filter(isTrack) }];
    });
}

/** False when the browser could not keep them, most likely for lack of room. */
export const writePlaylists = (playlists: readonly Playlist[]): boolean => writeJson(PLAYLISTS_KEY, playlists);

/** A playlist imported again takes the old one's place; new ones go to the top of your own order. */
export function merge(old: readonly Playlist[], added: readonly Playlist[]): Playlist[] {
    const byId = new Map(added.map(p => [p.id, p]));
    const known = new Set(old.map(p => p.id));
    return [...[...byId.values()].filter(p => !known.has(p.id)), ...old.map(p => byId.get(p.id) ?? p)];
}

/** "mine" is the order they are stored in. */
export function ordered(playlists: readonly Playlist[], order: Order): Playlist[] {
    const list = [...playlists];
    if (order === 'new') list.sort((a, b) => b.created - a.created);
    else if (order === 'updated') list.sort((a, b) => b.updated - a.updated);
    else if (order === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (order === 'size') list.sort((a, b) => b.tracks.length - a.tracks.length);
    return list;
}

/** Up to `count` songs to go by: half of them the latest added, the rest from anywhere in the list. */
export function sample<T>(songs: readonly T[], count: number, random: () => number = Math.random): T[] {
    if (songs.length <= count) return [...songs];
    const latest = songs.slice(-Math.ceil(count / 2));
    const rest = songs
        .slice(0, -latest.length)
        .map(song => ({ song, at: random() }))
        .sort((a, b) => a.at - b.at)
        .slice(0, count - latest.length)
        .map(x => x.song);
    return [...latest, ...rest];
}
