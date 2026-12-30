import { describe, expect, it } from 'vitest';
import type { Title } from './catalog';
import { completeSeen, readSeen, recommend } from './seen';

const title = (id: string, genre: string, people: string[] = [], rating = 7): Title => ({
    id,
    name: id,
    years: '2026',
    rating,
    released: null,
    genres: [genre],
    people,
    directors: [],
    plot: '',
    runtime: ''
});

describe('seen and recommended', () => {
    const seen = readSeen([
        { ...title('tt1', 'Crime', ['Ann']), type: 'movie', mine: 5 },
        { ...title('tt2', 'Horror'), type: 'movie', mine: 1 },
        { ...title('tt3', 'Drama'), type: 'movie', mine: 9 }
    ]);

    it('drops entries that are not whole', () => {
        expect(seen.map(s => s.id)).toEqual(['tt1', 'tt2']);
    });

    it('ranks by shared people and genres, leaving out the seen and the disliked', () => {
        const pool = [
            title('tt1', 'Crime'),
            title('tt4', 'Horror'),
            title('tt5', 'Crime'),
            title('tt6', 'Crime', ['Ann'])
        ];
        expect(recommend(pool, seen).map(t => t.id)).toEqual(['tt6', 'tt5']);
    });

    it('completes what was saved with fewer genres, keeping the own rating', () => {
        const fuller = { ...title('tt1', 'Crime'), genres: ['Crime', 'Anime'], rating: null };
        const [first, second] = completeSeen(seen, [fuller, title('tt9', 'Crime')]) ?? [];
        expect(first).toMatchObject({ genres: ['Crime', 'Anime'], rating: 7, mine: 5 });
        expect(second).toEqual(seen[1]);
        expect(completeSeen(seen, [title('tt1', 'Drama')])).toBeNull();
    });
});
