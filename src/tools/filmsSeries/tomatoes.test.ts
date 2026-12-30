import { describe, expect, it } from 'vitest';
import { readTomatoes } from './tomatoes';

const row = (id: string, score: string, at = ''): Record<string, { value: string }> => ({
    id: { value: id },
    score: { value: score },
    at: { value: at }
});

describe('Rotten Tomatoes scores', () => {
    it('keeps the latest percentage and leaves out average grades', () => {
        const bindings = [
            row('tt1', '91%', '2024-05-01T00:00:00Z'),
            row('tt1', '89%', '2020-05-01T00:00:00Z'),
            row('tt1', '8.0/10', '2025-05-01T00:00:00Z'),
            row('tt2', '40%'),
            row('tt3', '7/10')
        ];
        expect([...readTomatoes({ results: { bindings } })]).toEqual([
            ['tt1', 91],
            ['tt2', 40]
        ]);
    });

    it('takes an answer it cannot read as no scores', () => {
        expect(readTomatoes(null).size).toBe(0);
        expect(readTomatoes({ results: { bindings: [null] } }).size).toBe(0);
    });
});
