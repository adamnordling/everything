import { describe, expect, it } from 'vitest';
import { computeStats } from './stats';

const play = (endTime: string, trackName: string, msPlayed: number): Record<string, string | number> => ({
    endTime,
    artistName: 'Kent',
    trackName,
    msPlayed
});

describe('listening stats', () => {
    it('counts plays and skips, overall and by year', () => {
        const stats = computeStats([
            play('2025-06-01 12:00', '747', 3_600_000),
            play('2026-06-01 12:00', '747', 180_000),
            play('2026-06-01 13:00', 'Ingenting', 5_000),
            { nothing: true }
        ]);
        expect(stats?.['all']?.plays).toBe(2);
        expect(stats?.['all']?.skips).toBe(1);
        expect(stats?.['2026']?.topSongs).toEqual([['747', 'Kent', 1]]);
        expect(stats?.['2025']?.hours).toBe(1);
    });

    it('gives nothing for a file without plays', () => {
        expect(computeStats([{}])).toBeNull();
    });
});
