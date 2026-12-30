import { describe, expect, it } from 'vitest';
import type { Episode } from './details';
import { airText, bySoonest, nextLine, nextOf, readFollowing, type Followed } from './following';

const now = new Date(2026, 5, 10, 12).getTime();
/** An episode this many days from now, late in the evening. */
const airs = (days: number, season: number, episode: number): Episode => ({
    season,
    episode,
    at: new Date(2026, 5, 10 + days, 21).getTime()
});

const series = (id: string, upcoming: Episode[], status = 'Continuing'): Followed => ({
    id,
    name: id,
    years: '2024',
    rating: 8,
    tomatoes: null,
    released: null,
    genres: [],
    people: [],
    directors: [],
    plot: '',
    runtime: '',
    status,
    upcoming,
    checked: now
});

describe('followed series', () => {
    it('tells what comes next', () => {
        expect(nextOf(series('tt1', [airs(9, 2, 5), airs(5, 2, 4)]), now)).toMatchObject({ what: 'S2 E4', days: 5 });
    });

    it('names a premiere and episodes that come out together', () => {
        expect(nextOf(series('tt1', [airs(3, 3, 1), airs(3, 3, 2)]), now)?.what).toBe('Season 3 premiere');
        expect(nextOf(series('tt1', [airs(3, 3, 4), airs(3, 3, 5)]), now)?.what).toBe('S3 E4–5');
    });

    it('keeps what came out in the past two days in view', () => {
        const upcoming = [airs(-3, 1, 1), airs(-2, 1, 2), airs(5, 1, 3)];
        expect(nextOf(series('tt1', upcoming), now)).toMatchObject({ what: 'S1 E2', days: -2 });
        expect(nextOf(series('tt1', [airs(-3, 1, 1)]), now)).toBeNull();
    });

    it('says why there is nothing to tell', () => {
        expect(nextLine(series('tt1', []), now)).toBe('No date yet');
        expect(nextLine(series('tt1', [], 'Ended'), now)).toBe('Ended');
        expect(nextLine({ ...series('tt1', []), checked: 0 }, now)).toBe('Looking for dates…');
    });

    it('tells how soon an episode airs, or the date it did', () => {
        expect(airText(airs(1, 1, 1).at, now)).toBe('tomorrow');
        expect(airText(airs(5, 1, 1).at, now)).toBe('15 Jun, in 5 days');
        expect(airText(airs(-9, 1, 1).at, now)).toBe('1 Jun 2026');
    });

    it('puts what airs first on top and those without a date last', () => {
        const list = [series('b', []), series('a', []), series('c', [airs(4, 1, 1)]), series('d', [airs(1, 1, 1)])];
        expect(bySoonest(list, now).map(s => s.id)).toEqual(['d', 'c', 'a', 'b']);
    });

    it('drops entries and episodes that are not whole', () => {
        const whole = airs(1, 1, 1);
        const stored = [{ ...series('tt1', [whole]), upcoming: [whole, null, { season: 1 }] }, series('../x', [])];
        expect(readFollowing(stored)).toEqual([series('tt1', [whole])]);
    });
});
