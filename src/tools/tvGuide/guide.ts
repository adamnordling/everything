/** Channels, and which programmes a choice of day, type and time shows. */

export interface Programme {
    title: string;
    description: string;
    category: string;
    start: number;
    end: number;
}

export interface Channel {
    slug: string;
    name: string;
}

export type Kind = '' | 'Filmer' | 'Serier';

/** Only channels whose listings are in Swedish: several names in the source are the Danish editions. */
export const GROUPS: ReadonlyArray<{ name: string; channels: readonly Channel[] }> = [
    {
        name: 'Main channels',
        channels: [
            { slug: 'svt1', name: 'SVT1' },
            { slug: 'svt2', name: 'SVT2' },
            { slug: 'tv4', name: 'TV4' },
            { slug: 'kanal-5', name: 'Kanal 5' },
            { slug: 'tv6', name: 'TV6' },
            { slug: 'sjuan', name: 'Sjuan' },
            { slug: 'tv8', name: 'TV8' },
            { slug: 'tv10-hd', name: 'TV10' },
            { slug: 'tv12', name: 'TV12' },
            { slug: 'kanal-9', name: 'Kanal 9' },
            { slug: 'kanal-11', name: 'Kanal 11' }
        ]
    },
    {
        name: 'Film',
        channels: [
            { slug: 'tv4-film', name: 'TV4 Film' },
            { slug: 'tv4-guld', name: 'TV4 Guld' },
            { slug: 'tv4-hits', name: 'TV4 Hits' },
            { slug: 'tv4-stars', name: 'TV4 Stars' },
            { slug: 'v-film-premiere-hd', name: 'V Film Premiere' },
            { slug: 'sf-kanalen', name: 'SF-kanalen' }
        ]
    },
    {
        name: 'Music, facts and more',
        channels: [
            { slug: 'mtv-hd', name: 'MTV' },
            { slug: 'discovery-channel-hd', name: 'Discovery' },
            { slug: 'tlc-hd', name: 'TLC' },
            { slug: 'national-geographic', name: 'National Geographic' },
            { slug: 'tv4-fakta', name: 'TV4 Fakta' },
            { slug: 'kunskapskanalen', name: 'Kunskapskanalen' },
            { slug: 'svt-barn', name: 'SVT Barn' }
        ]
    }
];

/** A TV evening runs past midnight, so a listing day turns at 05:00. */
export const DAY_STARTS = 5;

const stockholm = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
});

/** The listing day a moment belongs to, and how many minutes into that day it is. */
export function listingTime(at: number): { day: string; minute: number } {
    const part = Object.fromEntries(stockholm.formatToParts(at).map(p => [p.type, p.value]));
    const hour = Number(part['hour']);
    const early = hour < DAY_STARTS;
    const date = new Date(Date.UTC(Number(part['year']), Number(part['month']) - 1, Number(part['day'])));
    if (early) date.setUTCDate(date.getUTCDate() - 1);
    return {
        day: date.toISOString().slice(0, 10),
        minute: (hour - DAY_STARTS + (early ? 24 : 0)) * 60 + Number(part['minute'])
    };
}

export interface Choice {
    day: string;
    kind: Kind;
    /** An hour of the day, or null for what is on now and after. */
    fromHour: number | null;
}

/** The programmes of the chosen day that are still on at the chosen time, or start after it. */
export function select(programmes: readonly Programme[], choice: Choice, now: number): Programme[] {
    const from = choice.fromHour === null ? null : ((choice.fromHour - DAY_STARTS + 24) % 24) * 60;
    return programmes.filter(p => {
        if (choice.kind && p.category !== choice.kind) return false;
        const onNow = p.start <= now && now < p.end;
        const start = listingTime(p.start);
        if (from === null) return onNow || (p.start > now && start.day === choice.day);
        return start.day === choice.day && start.minute + (p.end - p.start) / 60000 > from;
    });
}

/** Keeps the entries of an answer that have a title and real times, earliest first. */
export function readProgrammes(data: unknown): Programme[] {
    const list = (data as { programs?: unknown } | null)?.programs;
    if (!Array.isArray(list)) return [];
    return (list as Array<Record<string, unknown> | null>)
        .flatMap(p => {
            const start = Date.parse(String(p?.['start']));
            const end = Date.parse(String(p?.['end']));
            const title = p?.['title'];
            // "Off air" is not something to watch
            if (typeof title !== 'string' || title === 'Sändningsuppehåll' || !(end > start)) return [];
            const description = typeof p?.['description'] === 'string' ? p['description'] : '';
            return [{ title, description, category: String(p?.['category']), start, end }];
        })
        .sort((a, b) => a.start - b.start);
}
