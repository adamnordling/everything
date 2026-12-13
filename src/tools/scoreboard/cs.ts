/** Counter-Strike: Valve's official team ranking from GitHub, and tournament finals from Wikipedia. */
import type { Game, League, Side, Table } from './data';
import { getKept } from './http';
import { wikiTables } from './more';

// ---- Valve's regional standings ----

const LISTING = 'https://api.github.com/repos/ValveSoftware/counter-strike_regional_standings/contents/live';
const FILES = 'https://raw.githubusercontent.com/ValveSoftware/counter-strike_regional_standings/main/live';
const RANKED = 50;

/** Articles whose titles differ from the ranking's team names, so that no unrelated picture is shown. */
const ARTICLES: Partial<Record<string, string>> = {
    Vitality: 'Team Vitality',
    Spirit: 'Team Spirit',
    Falcons: 'Team Falcons',
    Liquid: 'Team Liquid',
    FURIA: 'Furia Esports',
    Aurora: 'Aurora Gaming',
    FaZe: 'FaZe Clan',
    G2: 'G2 Esports',
    MOUZ: 'MOUZ',
    'Natus Vincere': 'Natus Vincere',
    Astralis: 'Astralis',
    Fnatic: 'Fnatic',
    'Ninjas in Pyjamas': 'Ninjas in Pyjamas',
    'Virtus.pro': 'Virtus.pro',
    'The MongolZ': 'The MongolZ',
    paiN: 'PaiN Gaming',
    HEROIC: 'Heroic (esports)',
    Complexity: 'Complexity Gaming'
};

async function text(url: string): Promise<string> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    return res.text();
}

/** The date of the newest ranking, such as "2026_12_07". */
async function latestDate(): Promise<string> {
    const now = new Date().getFullYear();
    for (const year of [now, now - 1]) {
        const files = await getKept<Array<{ name?: string }>>(`${LISTING}/${year}`).catch(() => []);
        const date = files
            .flatMap(file => /^standings_global_(\d{4}_\d\d_\d\d)\.md$/.exec(file.name ?? '')?.[1] ?? [])
            .sort()
            .at(-1);
        if (date) return date;
    }
    throw new Error('No ranking found');
}

/** A ranking is a Markdown table: place, points, team, players. */
async function ranking(region: string, title: string, date: string): Promise<Table> {
    const markdown = await text(`${FILES}/${date.slice(0, 4)}/standings_${region}_${date}.md`);
    const rows = markdown.split('\n').flatMap(line => {
        const [, place, points, name, players] = line.split('|').map(part => part.trim());
        return name && /^\d+$/.test(place ?? '')
            ? [
                  {
                      name,
                      page: ARTICLES[name] ?? `${name} (esports)`,
                      place,
                      values: [points ?? '', players ?? ''],
                      form: []
                  }
              ]
            : [];
    });
    return {
        name: `${title}, ${date.replaceAll('_', '-')}`,
        rows: rows.slice(0, RANKED),
        minor: region !== 'global',
        // A ranking never finishes, so no date from the finals belongs beside it
        facts: []
    };
}

async function rankings(): Promise<Table[]> {
    const date = await latestDate();
    const answers = await Promise.allSettled(
        (
            [
                ['global', 'World ranking'],
                ['europe', 'Europe'],
                ['americas', 'Americas'],
                ['asia', 'Asia']
            ] as const
        ).map(([region, title]) => ranking(region, title, date))
    );
    const tables = answers.flatMap(a => (a.status === 'fulfilled' && a.value.rows.length ? [a.value] : []));
    if (!tables.length) throw new Error('No ranking found');
    return tables;
}

// ---- tournament finals ----

const MONTHS = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december'
];

/** The last day of a span such as "13 February - 3 March 2019" or "November 9–15". */
function lastDay(span: string, year: string | undefined): Date | undefined {
    const written = span.match(/\b(19|20)\d\d\b/g)?.at(-1) ?? year;
    const month = span.toLowerCase().match(new RegExp(MONTHS.join('|'), 'g'))?.at(-1);
    const date = span.match(/\b\d{1,2}\b/g)?.at(-1);
    if (!written || !month || !date) return undefined;
    return new Date(Date.UTC(Number(written), MONTHS.indexOf(month), Number(date), 12));
}

/** The column headings, which every page words its own way. */
interface Layout {
    page: string;
    name: string;
    winner: string;
    second: string;
    date?: string;
    result?: string;
    prize?: string;
    mvp?: string;
    venue?: string;
    /** Only rows naming this game count. */
    game?: string;
}

async function finals(layout: Layout): Promise<Game[]> {
    const tables = await wikiTables(layout.page);
    return tables.flatMap(({ head, rows }) => {
        const at = (label: string | undefined): number => (label ? head.indexOf(label) : -1);
        if (at(layout.winner) < 0 || at(layout.second) < 0) return [];
        return rows.flatMap((cells): Game[] => {
            const cell = (label: string | undefined): string => cells[at(label)]?.text ?? '';
            if (layout.game && !cell('Game').includes(layout.game)) return [];
            const title = cell(layout.name);
            const winner = cell(layout.winner);
            const second = cell(layout.second);
            const date = layout.date
                ? lastDay(cell(layout.date), /\b20\d\d\b/.exec(title)?.[0])
                : // No dates on this page, so the edition's number keeps the order
                  new Date(Date.UTC(2000, 0, Number(title)));
            if (!date || Number.isNaN(date.getTime())) return [];
            const done = !!winner && winner !== 'TBD';
            // Past its last day with no winner written down: cancelled, or the page is behind
            if (!done && Date.now() - date.getTime() > 36 * 3_600_000) return [];
            const extra = [
                cell(layout.prize) ? `Prize: ${cell(layout.prize)}` : '',
                done && cell(layout.mvp) ? `MVP: ${cell(layout.mvp)}` : ''
            ].filter(Boolean);
            const [a, b] = cell(layout.result).split(/[–-]/);
            const side = (name: string, label: string, score: string | undefined, won: boolean): Side => ({
                name,
                page: cells[at(label)]?.page,
                score: score?.trim() ?? '',
                winner: won
            });
            return [
                {
                    at: date,
                    undated: !layout.date,
                    dayOnly: true,
                    // Without dates an unplayed edition has no place in the calendar
                    state: done ? 'post' : 'pre',
                    title: done ? undefined : layout.date ? title : `Edition ${title}`,
                    info: [layout.date ? title : `Edition ${title}`, cell(layout.venue)].filter(Boolean),
                    lines: extra,
                    played: done,
                    home: side(winner, layout.winner, a, done),
                    away: side(second, layout.second, b, false)
                }
            ];
        });
    });
}

/** Who has won it most, counted from the finals. */
const titles =
    (layout: Layout) =>
    async (): Promise<Table[]> => {
        const record = new Map<string, { page?: string | undefined; won: number; finals: number }>();
        for (const game of await finals(layout)) {
            if (game.state !== 'post') continue;
            for (const side of [game.home, game.away]) {
                const entry = record.get(side.name) ?? { page: side.page, won: 0, finals: 0 };
                entry.won += side.winner ? 1 : 0;
                entry.finals++;
                record.set(side.name, entry);
            }
        }
        const rows = [...record]
            .sort(([, a], [, b]) => b.won - a.won || b.finals - a.finals)
            .map(([name, { page, won, finals: played }]) => ({
                name,
                page,
                values: [String(won), String(played)],
                form: []
            }));
        return rows.length ? [{ name: 'Most titles', rows, facts: [] }] : [];
    };

const tournament = (id: string, name: string, about: string, url: string, layout: Layout): League => ({
    id,
    name,
    about,
    sport: 'cs',
    columns: ['Titles', 'Finals'],
    watch: { label: 'Live Counter-Strike on Twitch', url },
    games: () => finals(layout),
    tables: titles(layout)
});

const CATEGORY = 'https://www.twitch.tv/directory/category/counter-strike';

/** A team's name as the ranking writes it, so that picking it there finds its finals. */
const short = (name: string): string => name.replace(/^Team | (Gaming|Esports|Clan)$/g, '');

/** Every tournament's finals that have a date, under one roof. */
async function latestFinals(): Promise<Game[]> {
    const answers = await Promise.allSettled(TOURNAMENTS.map(league => (league.games as NonNullable<League['games']>)(league)));
    if (answers.every(a => a.status === 'rejected')) throw new Error('No finals found');
    return answers
        .flatMap(a => (a.status === 'fulfilled' ? a.value : []))
        .filter(game => !game.undated)
        .map(game => ({
            ...game,
            home: { ...game.home, name: short(game.home.name) },
            away: { ...game.away, name: short(game.away.name) }
        }));
}

const TOURNAMENTS: readonly League[] = [
    tournament('cs-majors', 'Majors', 'The biggest tournaments in the game, held since 2013.', CATEGORY, {
        page: 'Counter-Strike_Major_Championships',
        name: 'Edition',
        date: 'Date',
        winner: 'Winner',
        result: 'Result',
        second: 'Runner-up'
    }),
    tournament(
        'iem',
        'IEM',
        'Intel Extreme Masters, with stops such as Katowice and Cologne.',
        'https://www.twitch.tv/eslcs',
        {
            page: 'Intel_Extreme_Masters',
            name: 'Event',
            date: 'Dates',
            venue: 'Venue',
            winner: 'Champion',
            second: 'Runner-up',
            prize: 'Prize Pool',
            game: 'Counter-Strike'
        }
    ),
    tournament(
        'epl',
        'ESL Pro League',
        'ESL’s long-running league, played twice a year for most of its history.',
        'https://www.twitch.tv/eslcs',
        {
            page: 'ESL_Pro_League',
            name: 'No.',
            venue: 'Location',
            winner: 'Winner',
            result: 'Score',
            second: 'Runner-up',
            prize: 'Prize money'
        }
    ),
    tournament(
        'blast',
        'BLAST',
        'BLAST’s tournament series, with events around the world.',
        'https://www.twitch.tv/blastpremier',
        {
            page: 'BLAST_Premier',
            name: 'Edition',
            date: 'Date',
            venue: 'Venue, Host city',
            winner: 'Champions',
            second: 'Runners-up',
            prize: 'Prize pool',
            mvp: 'MVP'
        }
    )
];

export const CS_LEAGUES: readonly League[] = [
    {
        id: 'cs-ranking',
        name: 'Ranking',
        about: 'Valve’s official team ranking, which decides who is invited to the Majors. Updated every month.',
        sport: 'cs',
        columns: ['Points', 'Players'],
        watch: { label: 'Live Counter-Strike on Twitch', url: CATEGORY },
        games: latestFinals,
        tables: rankings
    },
    ...TOURNAMENTS
];
