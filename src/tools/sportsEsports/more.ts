/** Hockey, basketball, American football, Formula 1, UFC, and championships. */
import type { Game, League, OnPart, Row, Side, Table } from './data';
import { readRecord, writeJson } from '../../core/storage';
import { day, getJson, season } from './http';

/** Stands in for the two sides of an event that has none. */
const NOBODY: Side = { name: '', score: '', winner: false };

// ---- Wikipedia tables ----

interface Cell {
    text: string;
    /** The article its first link leads to. */
    page?: string | undefined;
    /** A flag or logo inside the cell. */
    image?: string | undefined;
    /** The texts of its links: an athlete, then a country. */
    links: string[];
}

interface WikiTable {
    title: string;
    head: string[];
    rows: Cell[][];
}

const clean = (cell: Element): string =>
    cell.textContent
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

function read(cell: Element): Cell {
    const anchors = [...cell.querySelectorAll('a')].filter(a => clean(a));
    const title = anchors[0]?.title;
    const src = cell.querySelector('img')?.getAttribute('src');
    return {
        text: clean(cell),
        // A link to a season's article would not show the club's logo
        page: title && !/^\d{4}/.test(title) ? title : undefined,
        image: src?.startsWith('//') ? `https:${src}` : undefined,
        links: anchors.map(clean)
    };
}

/** The heading a table stands under. */
function heading(table: Element): string {
    for (let node: Element | null = table; node; node = node.parentElement) {
        for (let before = node.previousElementSibling; before; before = before.previousElementSibling) {
            const found = before.matches('.mw-heading, h2, h3, h4') ? before : null;
            if (found) return clean(found).replace(/edit$/, '');
        }
    }
    return '';
}

/** Matches and standings often read the same long page, so it is taken apart once. */
const parsed = new Map<string, { text: string; tables: WikiTable[] }>();

export async function wikiTables(page: string): Promise<WikiTable[]> {
    const { parse } = await getJson<{ parse?: { text?: string } }>(
        `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=text&format=json&formatversion=2&origin=*&redirects=1`
    );
    if (!parse?.text) throw new Error('No such page');
    const known = parsed.get(page);
    if (known?.text === parse.text) return known.tables;
    // A parsed document runs nothing, and only its text is read
    const doc = new DOMParser().parseFromString(parse.text, 'text/html');
    // Hidden style rules would otherwise count as text
    doc.querySelectorAll('style, sup').forEach(node => {
        node.remove();
    });
    const tables = [...doc.querySelectorAll('table')].flatMap(table => {
        const [first, ...rows] = [...table.rows].map(row => [...row.cells].map(read));
        return first ? [{ title: heading(table), head: first.map(cell => cell.text), rows }] : [];
    });
    parsed.set(page, { text: parse.text, tables });
    return tables;
}

/**
 * Tables that have all the wanted columns. The name is under Team or Nation, or else first.
 * A tied rank spans several rows, which leaves the later ones a cell short at the start.
 */
function pick(tables: WikiTable[], wanted: string[], limit: number): Table[] {
    const found = new Map<string, Table>();
    for (const { title, head, rows } of tables) {
        const columns = wanted.map(label => head.indexOf(label));
        if (columns.includes(-1)) continue;
        const named = head.findIndex(text => /^(Team|Nation|NOC|Club)/.test(text));
        const nameAt = Math.max(named, 0);
        const ranked = /^(Rank|Pos)/.test(head[0] ?? '');
        const list = rows.flatMap((raw): Row[] => {
            const short = ranked && raw.length < head.length && !/^\d+$/.test(raw[0]?.text ?? '');
            const cells: Cell[] = short ? [{ text: '', links: [] }, ...raw] : raw;
            // Marks such as "(C)" for champions or "*" for the host follow the name
            const cell = cells[nameAt];
            const name = cell?.text.replace(/(\s*\([A-Za-z, ]{1,6}\)|\*)+$/, '') ?? '';
            const values = columns.map(i => cells[i]?.text ?? '');
            return name && !name.startsWith('Total') && values.every(Boolean)
                ? [{ name, logo: cell?.image, page: cell?.page, values, form: [] }]
                : [];
        });
        const first = list[0]?.name;
        if (first && !found.has(first) && found.size < limit) {
            // A division table is titled by its first column
            found.set(first, { name: (named < 0 && head[0]) || title, rows: list });
        }
    }
    return [...found.values()];
}

const wikiStandings =
    (page: () => string, wanted: string[], limit = 1) =>
    async (): Promise<Table[]> =>
        pick(await wikiTables(page()), wanted, limit);

const split = (): string => `${season()}–${String((season() + 1) % 100).padStart(2, '0')}`;

// ---- Matches: TheSportsDB ----

const SPORTSDB = 'https://www.thesportsdb.com/api/v1/json/123';

interface SdbEvent {
    idEvent?: string;
    strTimestamp?: string;
    strVenue?: string;
    strSeason?: string;
    intRound?: string;
    strHomeTeam?: string;
    strAwayTeam?: string;
    strHomeTeamBadge?: string;
    strAwayTeamBadge?: string;
    intHomeScore?: string | null;
    intAwayScore?: string | null;
}

const events = async (path: string): Promise<SdbEvent[]> =>
    (await getJson<{ events?: SdbEvent[] | null }>(`${SPORTSDB}/${path}`)).events ?? [];

/**
 * The free answers are cut short, so matches are asked for by round where a league has them,
 * and otherwise day by day.
 */
const sdbGames =
    (id: number, by: 'round' | 'day') =>
    async (league: League): Promise<Game[]> => {
        const askLast = (): Promise<SdbEvent[]> => events(`eventspastleague.php?id=${id}`);
        const past = by === 'round' ? await askLast() : [];
        const round = Number(past[0]?.intRound);
        const paths =
            by === 'round' && round
                ? [round - 1, round, round + 1].map(
                      r => `eventsround.php?id=${id}&r=${r}&s=${past[0]?.strSeason ?? ''}`
                  )
                : [-3, -2, -1, 0, 1, 2].map(n => `eventsday.php?d=${day(n)}&l=${id}`);
        const answers = await Promise.allSettled(paths.map(events));
        const found = [...past, ...answers.flatMap(a => (a.status === 'fulfilled' ? a.value : []))];
        const isAhead = (e: SdbEvent): boolean => Date.parse(`${e.strTimestamp ?? ''}Z`) > Date.now();
        // The last match and the next are one each, so they are only asked for when nothing else holds any
        if (found.every(isAhead)) found.push(...(await askLast()));
        if (!found.some(isAhead)) found.push(...(await events(`eventsnextleague.php?id=${id}`)));
        const all = new Map(found.map(e => [e.idEvent, e]));
        return [...all.values()].flatMap((e): Game[] => {
            const at = new Date(`${e.strTimestamp ?? ''}Z`);
            if (!e.strHomeTeam || !e.strAwayTeam || Number.isNaN(at.getTime())) return [];
            const a = e.intHomeScore;
            const b = e.intAwayScore;
            const played = a != null && b != null;
            const age = Date.now() - at.getTime();
            const state = age < 0 ? 'pre' : age < 3 * 3_600_000 ? 'in' : 'post';
            // A past match without a score was postponed, not finished
            if (state === 'post' && !played) return [];
            const side = (name: string, logo: string | undefined, own: string, other: string): Side => ({
                name,
                logo,
                score: own,
                winner: state === 'post' && Number(own) > Number(other)
            });
            return [
                {
                    at,
                    state,
                    info: [Number(e.intRound) ? `Round ${e.intRound}` : '', e.strVenue ?? ''].filter(Boolean),
                    played,
                    home: side(e.strHomeTeam, e.strHomeTeamBadge, a ?? '', b ?? ''),
                    away: side(e.strAwayTeam, e.strAwayTeamBadge, b ?? '', a ?? ''),
                    link: state === 'post' ? undefined : league.watch
                }
            ];
        });
    };

// ---- Formula 1: Jolpica ----

const F1 = 'https://api.jolpi.ca/ergast/f1/current';

interface Driver {
    givenName?: string;
    familyName?: string;
    url?: string;
}

interface Race {
    raceName?: string;
    date?: string;
    time?: string;
    Circuit?: { circuitName?: string; Location?: { country?: string } };
    Results?: Array<{ position?: string; Driver?: Driver; Constructor?: { name?: string } }>;
}

interface Standing {
    points?: string;
    wins?: string;
    Driver?: Driver;
    Constructor?: { name?: string; url?: string };
}

interface F1Answer {
    MRData?: {
        RaceTable?: { Races?: Race[] };
        StandingsTable?: {
            StandingsLists?: Array<{ DriverStandings?: Standing[]; ConstructorStandings?: Standing[] }>;
        };
    };
}

const fullName = (driver: Driver | undefined): string =>
    `${driver?.givenName ?? ''} ${driver?.familyName ?? ''}`.trim();

/** The article's title out of its address. */
const article = (url: string | undefined): string | undefined => {
    const title = url?.split('/wiki/')[1];
    return title ? decodeURIComponent(title).replaceAll('_', ' ') : undefined;
};

async function f1Games(league: League, onPart?: OnPart): Promise<Game[]> {
    // One after another: the service allows only a few requests a second
    const calendar = (await getJson<F1Answer>(`${F1}.json`)).MRData?.RaceTable?.Races ?? [];
    const podium = new Map<string, string[]>();
    onPart?.(raceGames(calendar, podium, league));
    for (const place of [1, 2, 3]) {
        const answer = await getJson<F1Answer>(`${F1}/results/${place}.json?limit=40`);
        for (const race of answer.MRData?.RaceTable?.Races ?? []) {
            const result = race.Results?.[0];
            if (!race.raceName || !result) continue;
            podium.set(race.raceName, [
                ...(podium.get(race.raceName) ?? []),
                `${place}. ${fullName(result.Driver)} (${result.Constructor?.name ?? '?'})`
            ]);
        }
    }
    return raceGames(calendar, podium, league);
}

function raceGames(calendar: Race[], podium: Map<string, string[]>, league: League): Game[] {
    return calendar.flatMap((race): Game[] => {
        const at = new Date(`${race.date ?? ''}T${race.time ?? '12:00:00Z'}`);
        if (!race.raceName || Number.isNaN(at.getTime())) return [];
        const lines = podium.get(race.raceName);
        const done = !!lines || Date.now() - at.getTime() > 3 * 3_600_000;
        return [
            {
                at,
                state: done ? 'post' : at.getTime() < Date.now() ? 'in' : 'pre',
                title: race.raceName,
                info: [race.Circuit?.circuitName ?? '', race.Circuit?.Location?.country ?? ''].filter(Boolean),
                played: false,
                home: NOBODY,
                away: NOBODY,
                details: lines ? { label: `Winner: ${lines[0]?.slice(3) ?? ''}`, lines } : undefined,
                link: done ? undefined : league.watch
            }
        ];
    });
}

async function f1Tables(): Promise<Table[]> {
    const tables: Table[] = [];
    for (const [path, title] of [
        ['driverstandings', 'Drivers'],
        ['constructorstandings', 'Constructors']
    ] as const) {
        const list = (await getJson<F1Answer>(`${F1}/${path}.json`)).MRData?.StandingsTable?.StandingsLists?.[0];
        const rows = (list?.DriverStandings ?? list?.ConstructorStandings ?? []).map(s => ({
            name: s.Driver ? fullName(s.Driver) : (s.Constructor?.name ?? '?'),
            page: article(s.Driver?.url ?? s.Constructor?.url),
            values: [s.points ?? '-', s.wins ?? '-'],
            form: []
        }));
        if (rows.length) tables.push({ name: title, rows });
    }
    return tables;
}

/** Who has won it most, counted from finals. */
export function countTitles(games: Game[]): Table[] {
    const record = new Map<string, { page?: string | undefined; won: number; finals: number }>();
    for (const game of games) {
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
        .map(([name, { page, won, finals }]) => ({ name, page, values: [String(won), String(finals)], form: [] }));
    return rows.length ? [{ name: 'Most titles', rows, facts: [] }] : [];
}

// ---- UFC: Wikipedia lists ----

async function ufcGames(league: League): Promise<Game[]> {
    const tables = await wikiTables('List_of_UFC_events');
    return tables.flatMap(({ head, rows }) => {
        const [name, date, venue, place] = ['Event', 'Date', 'Venue', 'Location'].map(l => head.indexOf(l));
        if (name === undefined || name < 0 || date === undefined || date < 0) return [];
        // The list of past events goes back to 1993
        return rows.slice(0, 40).flatMap((cells): Game[] => {
            const at = new Date(cells[date]?.text ?? '');
            const title = cells[name]?.text;
            if (!title || Number.isNaN(at.getTime())) return [];
            // American cards run into the next day in Europe
            const done = Date.now() - at.getTime() > 36 * 3_600_000;
            return [
                {
                    at,
                    state: done ? 'post' : 'pre',
                    dayOnly: true,
                    title,
                    info: [cells[venue ?? -1]?.text ?? '', cells[place ?? -1]?.text ?? ''].filter(Boolean),
                    played: false,
                    home: NOBODY,
                    away: NOBODY,
                    link: done ? undefined : league.watch
                }
            ];
        });
    });
}

// ---- the leagues ----

const link = (label: string, url: string): League['watch'] => ({ label, url });
const MEDALS = ['Gold', 'Silver', 'Bronze', 'Total'];

const podium = (tables: () => Promise<Table[]>) => async (): Promise<Table[]> =>
    (await tables()).map(table => ({ ...table, podium: true }));

/** Every event's medallists. The cells are the event, then a name and a mark for each medal. */
async function athleticsEvents(): Promise<Game[]> {
    const tables = await wikiTables('2025_World_Athletics_Championships');
    return tables.flatMap(({ title, head, rows }) => {
        if (head.join() !== 'Event,Gold,Silver,Bronze') return [];
        return rows.flatMap((cells): Game[] => {
            const name = cells[0]?.text.replace(/details$/, '').trim();
            const lines = ['🥇', '🥈', '🥉'].flatMap((medal, i) => {
                const winner = cells[1 + i * 2];
                const [who, country] = winner?.links ?? [];
                const from = winner?.links.length === 2 ? ` (${country})` : '';
                return who ? [`${medal} ${who}${from} · ${cells[2 + i * 2]?.text ?? ''}`] : [];
            });
            return name && lines.length
                ? [
                      {
                          at: new Date('2025-09-21'),
                          undated: true,
                          state: 'post',
                          title: `${name} · ${title}`,
                          lines,
                          info: [],
                          played: false,
                          home: NOBODY,
                          away: NOBODY
                      }
                  ]
                : [];
        });
    });
}

const medals = (id: string, name: string, page: string, url: string, about: string): League => ({
    id,
    name,
    about,
    sport: 'champs',
    columns: MEDALS,
    watch: link('Official site', url),
    tables: podium(wikiStandings(() => page, MEDALS))
});

/** A football league whose table is on Wikipedia and whose matches come round by round. */
const roundLeague = (id: string, name: string, sdb: number, page: string, url: string, about: string): League => ({
    id,
    name,
    about,
    sport: 'football',
    columns: ['P', 'W', 'D', 'L', '+/-', 'Pts'],
    watch: link(`${name} official site`, url),
    sdb: true,
    games: sdbGames(sdb, 'round'),
    tables: wikiStandings(() => `${split()}_${page}`, ['Pld', 'W', 'D', 'L', 'GD', 'Pts'])
});

export const MORE_LEAGUES: readonly League[] = [
    roundLeague(
        'laliga',
        'La Liga',
        4335,
        'La_Liga',
        'https://www.laliga.com',
        'Spain’s top football league since 1929, with 20 clubs and the home of Real Madrid and Barcelona.'
    ),
    roundLeague(
        'seriea',
        'Serie A',
        4332,
        'Serie_A',
        'https://www.legaseriea.it',
        'Italy’s top football league in its present form since 1929, with 20 clubs playing for the scudetto.'
    ),
    {
        id: 'shl',
        name: 'SHL',
        about: 'Sweden’s top hockey league since 1975, with 14 clubs and a playoff for the Swedish title in spring.',
        sport: 'hockey',
        columns: ['P', 'W', 'OTW', 'OTL', 'L', '+/-', 'Pts'],
        watch: link('SHL', 'https://www.shl.se'),
        sdb: true,
        games: sdbGames(4419, 'round'),
        tables: wikiStandings(() => `${split()}_SHL_season`, ['Pld', 'W', 'OTW', 'OTL', 'L', 'GD', 'Pts'])
    },
    {
        id: 'nhl',
        name: 'NHL',
        about: 'The world’s best hockey league, founded in 1917: 32 clubs in the USA and Canada playing for the Stanley Cup.',
        sport: 'hockey',
        columns: ['GP', 'W', 'L', 'OTL', '+/-', 'Pts'],
        watch: link('NHL scores', 'https://www.nhl.com/scores'),
        sdb: true,
        games: sdbGames(4380, 'day'),
        tables: wikiStandings(() => `${split()}_NHL_season`, ['GP', 'W', 'L', 'OTL', 'GD', 'Pts'], 4)
    },
    {
        id: 'nba',
        name: 'NBA',
        about: 'The top basketball league since 1946, with 30 teams and 82 games each a season.',
        sport: 'basketball',
        columns: ['W', 'L', 'PCT'],
        watch: link('NBA games', 'https://www.nba.com/games'),
        sdb: true,
        games: sdbGames(4387, 'day'),
        tables: wikiStandings(() => `${split()}_NBA_season`, ['W', 'L', 'PCT'], 6)
    },
    {
        id: 'nfl',
        name: 'NFL',
        about: 'American football’s top league since 1920: 32 teams, ending in the Super Bowl, the most watched broadcast in the USA.',
        sport: 'american',
        columns: ['W', 'L', 'PCT'],
        watch: link('NFL scores', 'https://www.nfl.com/scores'),
        sdb: true,
        games: sdbGames(4391, 'round'),
        tables: wikiStandings(() => `${season()}_NFL_season`, ['W', 'L', 'PCT'], 8)
    },
    {
        id: 'f1',
        name: 'Formula 1',
        about: 'The top class of motor racing, with a world champion every year since 1950.',
        sport: 'f1',
        columns: ['Pts', 'Wins'],
        watch: link('Formula 1', 'https://www.formula1.com'),
        games: f1Games,
        tables: f1Tables
    },
    {
        id: 'ufc',
        name: 'UFC',
        about: 'The largest mixed martial arts promotion, holding events since 1993, now more than 40 a year.',
        sport: 'ufc',
        columns: [],
        watch: link('UFC events', 'https://www.ufc.com/events'),
        games: ufcGames
    },
    medals(
        'olympics',
        'Winter Olympics 2026',
        '2026_Winter_Olympics_medal_table',
        'https://www.olympics.com',
        'Milano Cortina, February 2026. Medals by nation; the Winter Games have been held since 1924.'
    ),
    {
        ...medals(
            'athletics',
            'Athletics Worlds 2025',
            '2025_World_Athletics_Championships',
            'https://worldathletics.org',
            'The World Athletics Championships in Tokyo, September 2025. Held since 1983.'
        ),
        games: athleticsEvents
    },
    {
        id: 'iihf',
        name: 'Hockey Worlds 2026',
        about: 'The IIHF World Championship in Switzerland, May 2026: the final ranking.',
        sport: 'champs',
        columns: ['P', 'W', 'OTW', 'OTL', 'L', '+/-', 'Pts'],
        watch: link('IIHF', 'https://www.iihf.com'),
        // Only the final ranking has a column for the group a team came from
        tables: podium(async () =>
            pick(
                (await wikiTables('2026_IIHF_World_Championship')).filter(t => t.head.includes('Grp')),
                ['Pld', 'W', 'OTW', 'OTL', 'L', 'GD', 'Pts'],
                1
            )
        )
    }
];

// ---- logos for whatever came without one ----

const IMAGES_KEY = 'everything:sports-esports:images:v1';

interface ImageAnswer {
    query?: {
        normalized?: Array<{ from: string; to: string }>;
        redirects?: Array<{ from: string; to: string }>;
        pages?: Array<{ title?: string; thumbnail?: { source?: string } }>;
    };
}

interface Pictured {
    name: string;
    logo?: string | undefined;
    page?: string | undefined;
}

/** Fills in the pictures `fillLogos` has found before, so that they are there from the first drawing. */
export function useSavedLogos(items: Pictured[]): void {
    const stored = readRecord(IMAGES_KEY) as Record<string, string>;
    for (const item of items) item.logo ??= stored[item.page ?? item.name];
}

/** Fills in the picture at the head of each one's Wikipedia article: a club's logo, a driver's photo, a flag. */
export async function fillLogos(items: Pictured[]): Promise<boolean> {
    const missing = items.filter(item => !item.logo && item.name && item.name !== 'TBD');
    if (!missing.length) return false;
    const stored = readRecord(IMAGES_KEY) as Record<string, string>;
    const titles = [...new Set(missing.map(item => item.page ?? item.name))].filter(title => !stored[title]).sort();
    for (let i = 0; i < titles.length; i += 50) {
        const batch = titles.slice(i, i + 50);
        const query = new URLSearchParams({
            action: 'query',
            format: 'json',
            formatversion: '2',
            origin: '*',
            prop: 'pageimages',
            piprop: 'thumbnail',
            pithumbsize: '64',
            pilicense: 'any',
            redirects: '1',
            titles: batch.join('|')
        });
        const { query: found } = await getJson<ImageAnswer>(`https://en.wikipedia.org/w/api.php?${query.toString()}`);
        const renamed = new Map([...(found?.normalized ?? []), ...(found?.redirects ?? [])].map(r => [r.from, r.to]));
        const images = new Map((found?.pages ?? []).map(p => [p.title, p.thumbnail?.source]));
        for (const title of batch) {
            const tidied = renamed.get(title) ?? title;
            const url = images.get(renamed.get(tidied) ?? tidied);
            if (url) stored[title] = url;
        }
    }
    // Read again, as another league's pictures may have been saved meanwhile
    const images = { ...(readRecord(IMAGES_KEY) as Record<string, string>), ...stored };
    writeJson(IMAGES_KEY, images);
    for (const item of missing) item.logo = images[item.page ?? item.name];
    return missing.some(item => item.logo);
}
