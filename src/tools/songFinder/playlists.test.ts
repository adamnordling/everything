import { describe, expect, it } from 'vitest';
import { parsePlaylist } from './parse';
import { merge, ordered, sample } from './playlists';

const csv = [
    '"Track URI","Track Name","Album Name","Artist Name(s)","Added At"',
    '"spotify:track:abc","Kickstart My Heart","Dr. Feelgood","Mötley Crüe","2020-05-01T10:00:00Z"',
    '"spotify:local:x","Demo, live","","Me, Someone","2024-01-01T10:00:00Z"'
].join('\n');

describe('playlists', () => {
    const rock = parsePlaylist('playlists/Hard_rock.csv', csv);

    it('reads an export', () => {
        expect(rock?.name).toBe('Hard rock');
        expect(rock?.created).toBe(Date.parse('2020-05-01T10:00:00Z'));
        expect(rock?.tracks.map(t => [t.title, t.artist, t.spotify])).toEqual([
            ['Kickstart My Heart', 'Mötley Crüe', 'abc'],
            ['Demo, live', 'Me', '']
        ]);
        expect(parsePlaylist('x.csv', 'a,b\n1,2')).toBeNull();
    });

    it('replaces a playlist imported again and sorts by age', () => {
        const other = { id: 'b', name: 'B', created: 0, updated: 0, tracks: [] };
        const list = merge([other], rock ? [rock] : []);
        expect(merge(list, [{ ...other, name: 'B2' }]).map(p => p.name)).toEqual(['Hard rock', 'B2']);
        expect(ordered([other, ...list], 'new')[0]?.name).toBe('Hard rock');
    });

    it('takes the latest songs and some of the rest', () => {
        expect(sample([1, 2, 3, 4, 5, 6], 4, () => 0)).toEqual([5, 6, 1, 2]);
    });
});
