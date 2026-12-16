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
    /** Where its logo is on Wikimedia Commons; without one the name stands alone. */
    logo?: string;
}

export type Kind = '' | 'Filmer' | 'Serier';

export const LOGOS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';

/** Only channels whose listings are in Swedish: for several, the plain name in the source is the Danish one. */
export const GROUPS: ReadonlyArray<{ name: string; channels: readonly Channel[] }> = [
    {
        name: 'Main channels',
        channels: [
            { slug: 'svt1', name: 'SVT1', logo: '1/1b/SVT1_logo_2016.svg/120px-SVT1_logo_2016.svg.png' },
            { slug: 'svt2', name: 'SVT2', logo: 'a/a6/SVT2_logo_2016.svg/120px-SVT2_logo_2016.svg.png' },
            { slug: 'tv3-hd', name: 'TV3', logo: '4/40/TV3_logo.svg/120px-TV3_logo.svg.png' },
            { slug: 'tv4', name: 'TV4', logo: 'c/cf/TV4sweden_logo.svg/120px-TV4sweden_logo.svg.png' },
            {
                slug: 'kanal-5',
                name: 'Kanal 5',
                logo: 'd/d3/Kanal_5_%26_TV5_Logo_2024.svg/120px-Kanal_5_%26_TV5_Logo_2024.svg.png'
            },
            { slug: 'tv6', name: 'TV6', logo: '3/30/Tv_6_logga.png/120px-Tv_6_logga.png' },
            { slug: 'sjuan', name: 'Sjuan', logo: '1/1f/Sjuan_2018.svg/120px-Sjuan_2018.svg.png' },
            {
                slug: 'tv8',
                name: 'TV8',
                logo: '9/9c/TV8_logo_for_Sweden_and_Lithuania.png/120px-TV8_logo_for_Sweden_and_Lithuania.png'
            },
            { slug: 'tv10-hd', name: 'TV10', logo: '2/2b/TV10_logo.svg/120px-TV10_logo.svg.png' },
            { slug: 'tv12', name: 'TV12', logo: '4/48/TV12_2018_logo.svg/120px-TV12_2018_logo.svg.png' },
            { slug: 'kanal-9', name: 'Kanal 9', logo: 'd/df/Kanal_9_Logo_2024.svg/120px-Kanal_9_Logo_2024.svg.png' },
            {
                slug: 'kanal-11',
                name: 'Kanal 11',
                logo: 'e/e7/Kanal_11_Logo_2024.svg/120px-Kanal_11_Logo_2024.svg.png'
            }
        ]
    },
    {
        name: 'Film and series',
        channels: [
            {
                slug: 'tv4-film',
                name: 'TV4 Film',
                logo: 'a/ac/TV4_Film_Logo_2023.svg/120px-TV4_Film_Logo_2023.svg.png'
            },
            {
                slug: 'tv4-guld',
                name: 'TV4 Guld',
                logo: 'c/c1/TV4_Guld_Logo_2023.svg/120px-TV4_Guld_Logo_2023.svg.png'
            },
            {
                slug: 'tv4-hits',
                name: 'TV4 Hits',
                logo: '4/45/TV4_Hits_Logo_2023.svg/120px-TV4_Hits_Logo_2023.svg.png'
            },
            { slug: 'tv4-stars', name: 'TV4 Stars' },
            {
                slug: 'v-film-premiere-hd',
                name: 'V Film Premiere',
                logo: '0/07/V_Film_logo_2020.svg/120px-V_Film_logo_2020.svg.png'
            },
            {
                slug: 'v-film-action-hd',
                name: 'V Film Action',
                logo: '0/07/V_Film_logo_2020.svg/120px-V_Film_logo_2020.svg.png'
            },
            {
                slug: 'v-film-hits-hd',
                name: 'V Film Hits',
                logo: '0/07/V_Film_logo_2020.svg/120px-V_Film_logo_2020.svg.png'
            },
            { slug: 'v-series-hd', name: 'V Series' },
            { slug: 'sf-kanalen', name: 'SF-kanalen' }
        ]
    },
    {
        name: 'Music, lifestyle and facts',
        channels: [
            {
                slug: 'mtv-hd',
                name: 'MTV',
                logo: '6/68/MTV_2021_%28brand_version%29.svg/120px-MTV_2021_%28brand_version%29.svg.png'
            },
            { slug: 'tlc-hd', name: 'TLC', logo: '7/74/TLC_Logo.svg/120px-TLC_Logo.svg.png' },
            {
                slug: 'discovery-channel-hd',
                name: 'Discovery',
                logo: '2/27/Discovery_Channel_-_Logo_2019.svg/120px-Discovery_Channel_-_Logo_2019.svg.png'
            },
            {
                slug: 'national-geographic',
                name: 'National Geographic',
                logo: '1/13/National_Geographic_Channel.svg/120px-National_Geographic_Channel.svg.png'
            },
            {
                slug: 'h2-hd',
                name: 'H2',
                logo: 'c/c9/History2_logo_%282022%29.svg/120px-History2_logo_%282022%29.svg.png'
            },
            { slug: 'id', name: 'ID', logo: '1/18/Logo_id.png/120px-Logo_id.png' },
            {
                slug: 'animal-planet-hd',
                name: 'Animal Planet',
                logo: '2/20/2018_Animal_Planet_logo.svg/120px-2018_Animal_Planet_logo.svg.png'
            },
            {
                slug: 'tv4-fakta',
                name: 'TV4 Fakta',
                logo: 'e/ef/TV4_Fakta_Logo_2023.svg/120px-TV4_Fakta_Logo_2023.svg.png'
            },
            {
                slug: 'kunskapskanalen',
                name: 'Kunskapskanalen',
                logo: '3/37/Kunskapskanalen_2017.svg/120px-Kunskapskanalen_2017.svg.png'
            },
            { slug: 'axess-tv', name: 'Axess TV', logo: '3/31/Axess_Television.svg/120px-Axess_Television.svg.png' },
            { slug: 'kanal-10', name: 'Kanal 10' }
        ]
    },
    {
        name: 'Children',
        channels: [
            { slug: 'svt-barn', name: 'SVT Barn' },
            {
                slug: 'nickelodeon-hd',
                name: 'Nickelodeon',
                logo: 'e/e5/Nickelodeon_2023_logo_%28outline%29.svg/120px-Nickelodeon_2023_logo_%28outline%29.svg.png'
            },
            {
                slug: 'nick-jr-hd',
                name: 'Nick Jr.',
                logo: 'c/c5/Nick_Jr._logo_2023_%28outline%29.svg/120px-Nick_Jr._logo_2023_%28outline%29.svg.png'
            }
        ]
    },
    {
        name: 'Sport',
        channels: [
            { slug: 'v-sport-1', name: 'V Sport 1' },
            { slug: 'v-sport-fotboll-hd', name: 'V Sport Fotboll' },
            {
                slug: 'eurosport-1-hd',
                name: 'Eurosport 1',
                logo: 'd/d0/Eurosport_1_Logo_2015.svg/120px-Eurosport_1_Logo_2015.svg.png'
            },
            { slug: 'tv4-fotboll', name: 'TV4 Fotboll' },
            { slug: 'tv4-hockey', name: 'TV4 Hockey' },
            { slug: 'atg-live', name: 'ATG Live' }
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

export type Sport = 'football' | 'hockey' | 'handball' | 'tennis' | 'motor' | 'other';

/** The listings have no field for the sport, so it is read from the title, then from the channel. */
export function sportOf(title: string, channel: string): Sport {
    const text = `${title} ${channel}`.toLowerCase();
    if (/hockey|\bshl\b|\bnhl\b/.test(text)) return 'hockey';
    if (/fotboll|premier league|championship highlights|bundesliga|ligue 1|allsvenskan/.test(text)) return 'football';
    if (text.includes('handboll')) return 'handball';
    if (text.includes('tennis') && !text.includes('bordtennis')) return 'tennis';
    if (/motorsport|formel|\bf1\b|rally|speedway|motogp|indycar/.test(text)) return 'motor';
    return 'other';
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
