import { describe, expect, it } from 'vitest';
import { addRatings, newest, readTitles, topRated } from './catalog';

const meta = (id: string, imdbRating: string, released: string): Record<string, string> => ({
    id,
    name: id,
    imdbRating,
    released
});

describe('films and series catalogue', () => {
    const titles = readTitles({
        metas: [
            meta('tt1', '6.0', '2026-01-10'),
            meta('tt2', '', '2026-05-10'),
            meta('tt3', '8.0', '2001-01-01'),
            meta('../x', '9.0', '2026-01-01')
        ]
    });

    it('lets only IMDb ids through', () => {
        expect(titles.map(t => t.id)).toEqual(['tt1', 'tt2', 'tt3']);
    });

    it('lists the past year, newest first', () => {
        expect(newest(titles, Date.parse('2026-06-01')).map(t => t.id)).toEqual(['tt2', 'tt1']);
    });

    it('fills in only the ratings that are missing', () => {
        const answer = [
            { imdbId: 'tt1', rating: 9.9 },
            { imdbId: 'tt2', rating: 7.5 }
        ];
        expect(addRatings(titles, answer).map(t => t.rating)).toEqual([6, 7.5, 8]);
        expect(addRatings(titles, { error: 'nope' })).toEqual(titles);
    });

    it('ranks by rating and drops the unrated', () => {
        expect(topRated(titles).map(t => t.id)).toEqual(['tt3', 'tt1']);
    });

    it('calls only animation made in Japan first of all anime', () => {
        const metas = [
            { id: 'tt1', name: 'a', genres: ['Animation'], country: 'Japan, United States' },
            { id: 'tt2', name: 'b', genres: ['Animation'], country: 'United States, Japan' },
            { id: 'tt3', name: 'c', genres: ['Drama'], country: 'Japan' }
        ];
        expect(readTitles({ metas }).map(t => t.genres)).toEqual([['Animation', 'Anime'], ['Animation'], ['Drama']]);
    });
});
