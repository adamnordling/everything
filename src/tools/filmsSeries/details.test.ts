import { describe, expect, it } from 'vitest';
import { readDetails } from './details';

const episode = (season: number, firstAired?: string): { season: number; firstAired: string | undefined } => ({
    season,
    firstAired
});

describe('title details', () => {
    const { seasons } = readDetails(
        {
            meta: {
                videos: [
                    episode(0, '2020-01-01T12:00:00Z'),
                    episode(1, '2025-03-01T12:00:00Z'),
                    episode(1, '2025-03-01T12:00:00Z'),
                    episode(2, '2026-05-01T12:00:00Z'),
                    episode(2, '2026-07-01T12:00:00Z'),
                    episode(3)
                ]
            }
        },
        Date.parse('2026-06-01')
    );

    it('tells when each season came out or is due, leaving out the extras', () => {
        expect(seasons).toEqual([
            ['Season 1', '1 March 2025, all 2 episodes at once'],
            ['Season 2', 'Started 1 May 2026. 1 of 2 episodes out, next one 1 July 2026'],
            ['Season 3', '1 episode, no date yet']
        ]);
    });

    it('lists the episodes to come, soonest first', () => {
        const { upcoming } = readDetails(
            {
                meta: {
                    videos: [
                        { season: 2, episode: 2, firstAired: '2026-07-08T12:00:00Z' },
                        { season: 2, number: 1, firstAired: '2026-07-01T12:00:00Z' },
                        { season: 1, episode: 1, firstAired: '2025-07-01T12:00:00Z' },
                        { season: 0, episode: 1, firstAired: '2026-07-01T12:00:00Z' },
                        { season: 3, episode: 1 }
                    ]
                }
            },
            Date.parse('2026-06-01')
        );
        expect(upcoming).toEqual([
            { season: 2, episode: 1, at: Date.parse('2026-07-01T12:00:00Z') },
            { season: 2, episode: 2, at: Date.parse('2026-07-08T12:00:00Z') }
        ]);
    });
});
