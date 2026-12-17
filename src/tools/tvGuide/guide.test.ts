import { describe, expect, it } from 'vitest';
import { listingTime, readProgrammes, select, type Programme } from './guide';

// December, so Stockholm is one hour ahead of UTC
const at = (iso: string): number => Date.parse(iso);
const show = (title: string, start: string, end: string, category = 'Serier'): Programme => ({
    title,
    description: '',
    category,
    start: at(start),
    end: at(end)
});

describe('listingTime', () => {
    it('counts the small hours to the evening before', () => {
        expect(listingTime(at('2026-12-17T01:30:00Z'))).toEqual({ day: '2026-12-16', minute: 1290 });
    });
});

describe('select', () => {
    const list = [
        show('Early', '2026-12-16T10:00:00Z', '2026-12-16T11:00:00Z'),
        show('Long film', '2026-12-16T18:00:00Z', '2026-12-16T20:00:00Z', 'Filmer'),
        show('Late', '2026-12-16T23:30:00Z', '2026-12-17T00:00:00Z')
    ];
    const titles = (fromHour: number | null, kind: '' | 'Filmer' = ''): string[] =>
        select(list, { day: '2026-12-16', kind, fromHour }, at('2026-12-16T19:30:00Z')).map(p => p.title);

    it('shows what is on now and later', () => {
        expect(titles(null)).toEqual(['Long film', 'Late']);
    });

    it('includes what is still running at the chosen hour', () => {
        expect(titles(20)).toEqual(['Long film', 'Late']);
        expect(titles(6, 'Filmer')).toEqual(['Long film']);
    });
});

describe('readProgrammes', () => {
    it('drops off-air and broken entries', () => {
        const good = { title: 'A', start: '2026-12-16T10:00:00Z', end: '2026-12-16T11:00:00Z' };
        const data = { programs: [good, { ...good, title: 'Sändningsuppehåll' }, null, { title: 'B' }] };
        expect(readProgrammes(data).map(p => p.title)).toEqual(['A']);
        expect(readProgrammes('nonsense')).toEqual([]);
    });
});
