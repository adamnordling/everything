/** Matches and tables from free services that let a browser read them without a key. */
import { readRecord, writeJson } from '../../core/storage';
import { day, forget, getJson, season } from './http';
import { MORE_LEAGUES } from './more';
import { CS_LEAGUES } from './cs';
import { TOUR_LEAGUES } from './tour';

export { forget };

export const SPORTS = [
    { id: 'lol', name: 'League of Legends', section: 'esports' },
    { id: 'cs', name: 'Counter-Strike 2', section: 'esports' },
    { id: 'dota', name: 'Dota 2', section: 'esports' },
    { id: 'football', name: 'Football', section: 'sports' },
    { id: 'hockey', name: 'Hockey', section: 'sports' },
    { id: 'basketball', name: 'Basketball', section: 'sports' },
    { id: 'baseball', name: 'Baseball', section: 'sports' },
    { id: 'american', name: 'American football', section: 'sports' },
    { id: 'ufc', name: 'UFC', section: 'sports' },
    { id: 'f1', name: 'Formula 1', section: 'sports' },
    { id: 'tennis', name: 'Tennis', section: 'sports' },
    { id: 'golf', name: 'Golf', section: 'sports' },
    { id: 'champs', name: 'Championships', section: 'sports' }
] as const;
export type SportId = (typeof SPORTS)[number]['id'];

export interface Link {
    label: string;
    url: string;
}

/** Gets the matches known so far while the rest are still on their way. */
export type OnPart = (games: Game[]) => void;

export interface League {
    id: string;
    name: string;
    sport: SportId;
    /** Its matches come from TheSportsDB, which allows only about 30 requests a minute. */
    sdb?: boolean;
    /** Column headings of the standings; none when the source has no table. */
    columns: readonly string[];
    /** One or two sentences on what it is. */
    about: string;
    /** Where to watch or follow it. */
    watch: Link;
    /** Leaguepedia page names that belong to it, as LIKE patterns, and how many days of them to ask for. */
    pages?: readonly string[];
    days?: number;
    /** OpenLigaDB's short name for a football competition. */
    liga?: string;
    /** Its season, where that is not the running club season. */
    season?: number;
    /** How a league from another source is fetched. */
    games?: (league: League, onPart?: OnPart) => Promise<Game[]>;
    tables?: (league: League) => Promise<Table[]>;
}

const LOL_COLUMNS = ['W', 'L', 'Win %'];
const LOL_ESPORTS: Link = { label: 'Watch on LoL Esports', url: 'https://lolesports.com' };

const lol = (name: string, about: string): League => ({
    id: name.toLowerCase(),
    name,
    about,
    sport: 'lol',
    columns: LOL_COLUMNS,
    watch: { label: `Watch ${name} on Twitch`, url: `https://www.twitch.tv/${name.toLowerCase()}` },
    pages: [`${name}/%`],
    days: 180
});

/** Once a year, so the last one is asked for from further back. */
const event = (id: string, name: string, page: string, about: string, watch = LOL_ESPORTS): League => ({
    id,
    name,
    about,
    sport: 'lol',
    columns: LOL_COLUMNS,
    watch,
    pages: [page],
    days: 400
});

function football(id: string, name: string, liga: string, url: string, about: string): League {
    return {
        id,
        name,
        about,
        sport: 'football',
        columns: ['P', 'W', 'D', 'L', '+/-', 'Pts'],
        watch: { label: `${name} official site`, url },
        liga
    };
}

const LOL_LEAGUES: readonly League[] = [
    lol(
        'LEC',
        'Europe’s top league, started in 2013 as the EU LCS. 10 teams, and up to 562,000 viewers at once in spring 2026.'
    ),
    lol(
        'LCK',
        'South Korea’s league, running since 2012 and home of T1. 10 teams, and a peak of 1.56 million viewers in 2026, the most of any league here.'
    ),
    lol(
        'LPL',
        'China’s league, running since 2013. Most fans watch on Chinese platforms, which are not counted: elsewhere it peaked at 177,000 in 2026.'
    ),
    lol(
        'LCS',
        'North America’s league, running since 2013. 8 teams in 2026, and its summer final drew 279,000 viewers, the most since 2022.'
    ),
    event(
        'first-stand',
        'First Stand',
        '%First Stand%',
        'The year’s first international tournament, new in 2025. Bilibili Gaming’s 2026 final against G2 in São Paulo peaked at 1.5 million viewers.'
    ),
    event(
        'msi',
        'MSI',
        '%Mid-Season Invitational%',
        'The Mid-Season Invitational, held since 2015: each region’s best meet halfway through the year. 2026 peaked above 2 million viewers.'
    ),
    event(
        'ewc',
        'Esports World Cup',
        '%Esports World Cup%',
        'A many-game festival started in 2024. In 2026, 16 League of Legends teams played in Paris for $2,000,000.',
        { label: 'Esports World Cup', url: 'https://esportsworldcup.com' }
    ),
    event(
        'worlds',
        'Worlds',
        '%Season World Championship%',
        'The World Championship, held since 2011 and the biggest event in the game. The 2025 final peaked at 6.7 million viewers, not counting China.'
    )
];

export const LEAGUES: readonly League[] = [
    // First, so that it is where League of Legends opens
    {
        id: 'lol-latest',
        name: 'Latest',
        about: 'Live, upcoming and finished matches from every league and event here.',
        sport: 'lol',
        columns: [],
        watch: LOL_ESPORTS,
        pages: LOL_LEAGUES.flatMap(l => l.pages ?? []),
        days: 90
    },
    ...LOL_LEAGUES,
    ...CS_LEAGUES,
    ...MORE_LEAGUES,
    ...TOUR_LEAGUES,
    {
        id: 'hockey-latest',
        name: 'Latest',
        about: 'Live, upcoming and finished games from the SHL and the NHL.',
        sport: 'hockey',
        columns: [],
        watch: { label: 'NHL scores', url: 'https://www.nhl.com/scores' },
        games: (_, onPart) => latestOf('hockey', onPart)
    },
    {
        id: 'tennis-latest',
        name: 'Latest',
        about: 'The finals of the last two weeks and the next two, from both tours.',
        sport: 'tennis',
        columns: [],
        watch: { label: 'ATP Tour', url: 'https://www.atptour.com' },
        games: (_, onPart) => latestOf('tennis', onPart)
    },
    {
        id: 'dota-pro',
        name: 'Latest',
        about: 'The latest professional Dota 2 series, with tables counted from them. Dota’s biggest event is The International, held since 2011.',
        sport: 'dota',
        columns: LOL_COLUMNS,
        watch: { label: 'Live Dota 2 on Twitch', url: 'https://www.twitch.tv/directory/category/dota-2' }
    },
    {
        id: 'football-latest',
        name: 'Latest',
        about: 'Live, upcoming and finished matches from every competition here, two weeks each way.',
        sport: 'football',
        columns: [],
        watch: { label: 'Football scores', url: 'https://www.bbc.com/sport/football/scores-fixtures' },
        games: (_, onPart) => latestOf('football', onPart)
    },
    {
        id: 'allsvenskan',
        name: 'Allsvenskan',
        about: 'Sweden’s top football league since 1924, with 16 clubs playing from spring to autumn.',
        sport: 'football',
        columns: ['P', 'W', 'D', 'L', '+/-', 'Pts'],
        watch: { label: 'Allsvenskan', url: 'https://allsvenskan.se' }
    },
    football(
        'pl',
        'Premier League',
        'pl',
        'https://www.premierleague.com',
        'England’s top league since 1992, with 20 clubs. The most watched football league in the world.'
    ),
    football(
        'bl1',
        'Bundesliga',
        'bl1',
        'https://www.bundesliga.com/en/bundesliga/matchday',
        'Germany’s top football league since 1963. 18 clubs, and 41,562 fans at the average match in 2025/26.'
    ),
    football(
        'bl2',
        '2. Bundesliga',
        'bl2',
        'https://www.bundesliga.com/en/2bundesliga',
        'Germany’s second tier since 1974, with 18 clubs fighting for promotion.'
    ),
    football(
        'ucl',
        'Champions League',
        'ucl',
        'https://www.uefa.com/uefachampionsleague/',
        'Europe’s biggest club tournament since 1955. 36 clubs share one league phase before the knockouts.'
    ),
    football(
        'uel',
        'Europa League',
        'uel2026',
        'https://www.uefa.com/uefaeuropaleague/',
        'Europe’s second club tournament since 1971, with 36 clubs in its league phase.'
    ),
    // Knockouts and groups do not make one table
    {
        ...football(
            'dfb',
            'DFB-Pokal',
            'dfb',
            'https://www.dfb.de',
            'Germany’s knockout cup since 1935, open to 64 clubs from every level.'
        ),
        columns: []
    },
    {
        ...football(
            'wm',
            'World Cup',
            'wm26',
            'https://www.fifa.com',
            'Held since 1930. The 2026 edition in the USA, Canada and Mexico was the first with 48 nations and 104 matches.'
        ),
        columns: [],
        season: 2026
    },
    {
        id: 'mlb',
        name: 'MLB',
        about: 'Major League Baseball: 30 clubs in the United States and Canada, with a World Series first played in 1903.',
        sport: 'baseball',
        columns: ['W', 'L', 'Pct'],
        watch: { label: 'MLB scoreboard', url: 'https://www.mlb.com/scores' }
    }
];

export interface Side {
    name: string;
    logo?: string | undefined;
    /** Its Wikipedia article, for the logo, where the name alone could mislead. */
    page?: string | undefined;
    score: string;
    winner: boolean;
}

export interface Game {
    at: Date;
    state: 'pre' | 'in' | 'post';
    /** For an event without two sides, such as a race. */
    title?: string | undefined;
    /** Shown under the title. */
    lines?: string[];
    /** When only the championship's date is known, so none is shown. */
    undated?: boolean;
    /** When the source knows the date but not the time. */
    dayOnly?: boolean;
    /** Short facts: the round, the format, the stadium. */
    info: string[];
    /** Whether the score means anything. */
    played: boolean;
    home: Side;
    away: Side;
    /** Folded away under the match: goal scorers, or a series' games. */
    details?: { label: string; lines: string[] } | undefined;
    link?: Link | undefined;
}

export type Result = 'W' | 'D' | 'L';

export interface Row {
    name: string;
    logo?: string | undefined;
    page?: string | undefined;
    values: string[];
    prize?: string | undefined;
    /** Final placing, where the event has one. */
    place?: string | undefined;
    /** The latest results, oldest first. */
    form: Result[];
}

export interface Table {
    name: string;
    rows: Row[];
    /** A side stage such as the play-ins. */
    minor?: boolean;
    /** The order is the result, so the first three are medallists. */
    podium?: boolean;
    /** Whether it is over, the winner and the money, as far as the source knows. */
    facts?: string[];
}

/** A team's last five results among games in any order. */
function formOf(games: Game[], team: string): Result[] {
    return games
        .filter(g => g.state === 'post' && g.played && (g.home.name === team || g.away.name === team))
        .sort((a, b) => +a.at - +b.at)
        .slice(-5)
        .map(g => {
            const [own, other] = g.home.name === team ? [g.home, g.away] : [g.away, g.home];
            return own.winner ? 'W' : other.winner ? 'L' : 'D';
        });
}

// ---- League of Legends: Leaguepedia ----

interface LolMatch {
    t1?: string;
    t2?: string;
    start?: string;
    winner?: string;
    s1?: string;
    s2?: string;
    page?: string;
    bo?: string;
    tab?: string;
}

async function lolMatches(league: League): Promise<LolMatch[]> {
    const query = new URLSearchParams({
        action: 'cargoquery',
        format: 'json',
        origin: '*',
        tables: 'MatchSchedule=MS',
        fields: 'MS.Team1=t1,MS.Team2=t2,MS.DateTime_UTC=start,MS.Winner=winner,MS.Team1Score=s1,MS.Team2Score=s2,MS.OverviewPage=page,MS.BestOf=bo,MS.Tab=tab',
        // The upper end keeps far-off fixtures from filling the 500 rows
        where: `(${(league.pages ?? []).map(page => `MS.OverviewPage LIKE "${page}"`).join(' OR ')}) AND MS.DateTime_UTC >= "${day(-(league.days ?? 180))}" AND MS.DateTime_UTC <= "${day(60)}"`,
        order_by: 'MS.DateTime_UTC DESC',
        limit: '500'
    });
    const { cargoquery } = await getJson<{ cargoquery?: Array<{ title: LolMatch }> }>(
        `https://lol.fandom.com/api.php?${query.toString()}`
    );
    return (cargoquery ?? []).map(row => row.title);
}

const LOGO_KEY = 'everything:sports-esports:logos:v1';

interface LogoAnswer {
    query?: {
        normalized?: Array<{ from: string; to: string }>;
        redirects?: Array<{ from: string; to: string }>;
        pages?: Record<string, { title?: string; imageinfo?: Array<{ thumburl?: string }> }>;
    };
}

const savedLogos = (): Record<string, string> => readRecord(LOGO_KEY) as Record<string, string>;

/** Fills in the teams' logos. The wiki refuses guessed addresses, so it is asked for them, 50 at a time. */
export async function fillLolLogos(items: Array<{ name: string; logo?: string | undefined }>): Promise<boolean> {
    const missing = items.filter(item => !item.logo && item.name !== 'TBD');
    const stored = savedLogos();
    const teams = [...new Set(missing.map(item => item.name))].filter(name => !stored[name]).sort();
    const file = (team: string): string => `File:${team}logo square.png`;
    const batches = Array.from({ length: Math.ceil(teams.length / 50) }, (_, i) => teams.slice(i * 50, i * 50 + 50));
    const found: Record<string, string> = {};
    // Initials stand in for the logos of a batch that failed
    await Promise.allSettled(
        batches.map(async batch => {
            const query = new URLSearchParams({
                action: 'query',
                format: 'json',
                origin: '*',
                prop: 'imageinfo',
                iiprop: 'url',
                iiurlwidth: '64',
                redirects: '1',
                titles: batch.map(file).join('|')
            });
            const { query: answer } = await getJson<LogoAnswer>(`https://lol.fandom.com/api.php?${query.toString()}`);
            const renamed = new Map(
                [...(answer?.normalized ?? []), ...(answer?.redirects ?? [])].map(r => [r.from, r.to])
            );
            const urls = new Map(Object.values(answer?.pages ?? {}).map(p => [p.title, p.imageinfo?.[0]?.thumburl]));
            for (const team of batch) {
                // A title may be tidied first and then redirected
                let title = file(team);
                title = renamed.get(title) ?? title;
                title = renamed.get(title) ?? title;
                const url = urls.get(title);
                if (url) found[team] = url;
            }
        })
    );
    // Read again, as another league's logos may have been saved meanwhile
    const logos = { ...savedLogos(), ...found };
    if (Object.keys(found).length) writeJson(LOGO_KEY, logos);
    for (const item of missing) item.logo = logos[item.name];
    return missing.some(item => item.logo);
}

function lolGame(m: LolMatch, league: League, logos: Record<string, string>): Game | undefined {
    const at = new Date(`${(m.start ?? '').replace(' ', 'T')}Z`);
    if (!m.t1 || !m.t2 || Number.isNaN(at.getTime())) return undefined;
    const done = m.winner === '1' || m.winner === '2';
    // Without a winner a past start means it is being played, unless it is so old that it never was
    const age = Date.now() - at.getTime();
    if (!done && age > 6 * 3_600_000) return undefined;
    const side = (name: string, score: string | undefined, number: string): Side => ({
        name,
        logo: logos[name],
        score: score ?? '',
        winner: m.winner === number
    });
    return {
        at,
        state: done ? 'post' : age > 0 ? 'in' : 'pre',
        // Matches from everywhere need the league's name too
        info: [
            m.page
                ?.split('/')
                .slice(league.columns.length ? 1 : 0)
                .join(' · ') ?? '',
            m.tab ?? '',
            m.bo ? `Best of ${m.bo}` : ''
        ].filter(Boolean),
        played: done,
        home: side(m.t1, m.s1, '1'),
        away: side(m.t2, m.s2, '2'),
        link: done ? undefined : league.watch
    };
}

/** Stages that are shown smaller, under the main table. */
const SIDE_STAGE = /play-?in|playoff|final|qualifier|promotion/i;

/** A league's pages end in the split, an event's may; what is left names the edition. */
const edition = (page: string): string => {
    const parts = page.split('/');
    return parts.length > 1 ? parts.slice(0, -1).join('/') : page;
};

interface LolFact {
    page?: string;
    end?: string;
    pool?: string;
    currency?: string;
    team?: string;
    place?: string;
    /** As written, such as "3-4". */
    placing?: string;
    prize?: string;
    unit?: string;
}

/** Each page's end date, prize pool and winner. Nothing when the wiki cannot say. */
async function lolFacts(pages: string[]): Promise<LolFact[]> {
    const query = new URLSearchParams({
        action: 'cargoquery',
        format: 'json',
        origin: '*',
        tables: 'Tournaments=T,TournamentResults=R',
        join_on: 'T.OverviewPage=R.OverviewPage',
        fields: 'T.OverviewPage=page,T.Date=end,T.Prizepool=pool,T.Currency=currency,R.Team=team,R.Place=placing,R.Place_Number=place,R.Prize=prize,R.PrizeUnit=unit',
        where: pages.map(page => `T.OverviewPage="${page.replaceAll('"', '')}"`).join(' OR '),
        limit: '500'
    });
    try {
        const { cargoquery } = await getJson<{ cargoquery?: Array<{ title: LolFact }> }>(
            `https://lol.fandom.com/api.php?${query.toString()}`
        );
        return (cargoquery ?? []).map(row => row.title);
    } catch {
        return [];
    }
}

const dateText = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** An amount as the wiki writes it, or nothing if it holds no figure. */
function money(amount: string | undefined, currency: string | undefined): string {
    const figure = amount?.replace(/<[^>]*>/g, '').trim() ?? '';
    return /[1-9]/.test(figure) ? `${figure} ${currency ?? ''}`.trim() : '';
}

const SIGNS: Record<string, string> = { USD: '$', EUR: '€', KRW: '₩', CNY: '¥' };

const amountOf = (prize: string | undefined): number => Number(prize?.replaceAll(',', '')) || 0;

/** Such as "50,000 $". */
const amountText = (amount: number, unit = ''): string =>
    `${amount.toLocaleString('en-US')} ${SIGNS[unit] ?? unit}`.trim();

/** The final placings for a page. An event files them under its edition, above the main stage's page. */
function placings(facts: LolFact[], page: string, main: string): LolFact[] {
    const own = facts.filter(f => f.page === page && f.team);
    return own.length || page !== main ? own : facts.filter(f => f.page === edition(page) && f.team);
}

/** What is known about one stage: finished or not, and the money on offer. */
function stageFacts(matches: LolMatch[], page: string, facts: LolFact[], placed: LolFact[]): string[] {
    const own = matches.filter(m => m.page === page);
    const starts = own.filter(m => m.winner).map(m => m.start ?? '');
    const last = starts.sort().at(-1)?.slice(0, 10) ?? '';
    const fact = facts.find(f => f.page === page && f.end) ?? placed[0];
    const today = day(0);
    // Without an end date: over when nothing is left to play and a week has passed
    const unplayed = own.some(m => !m.winner && (m.start ?? '') > day(-1));
    const over = fact?.end ? fact.end < today : !unplayed && last < day(-7);
    const date = new Date(over ? (fact?.end ?? last) : last);
    const when = Number.isNaN(date.getTime()) ? '' : dateText.format(date);
    // Where the wiki names no pool, the prizes paid out add up to it
    const paid = placed.reduce((sum, f) => sum + amountOf(f.prize), 0);
    const pool =
        money(placed[0]?.pool ?? fact?.pool, placed[0]?.currency ?? fact?.currency) ||
        (paid ? amountText(paid, placed.find(f => amountOf(f.prize))?.unit) : '');
    return [
        // First, as it goes beside the table's name
        over ? `✓ Finished ${when}` : `● Ongoing, last result ${when}`,
        pool ? `Prize pool: ${pool}` : ''
    ].filter(Boolean);
}

/** Counted from the latest edition's matches; Leaguepedia's own tiebreakers are not applied. */
async function lolTable(league: League): Promise<Table[]> {
    const matches = await lolMatches(league);
    const logos = savedLogos();
    const played = matches.flatMap(m => (m.winner && m.page ? [m.page] : []));
    // Newest first, so this is the latest regular season, or the event's main stage
    const main = played.find(page => !SIDE_STAGE.test(page)) ?? played[0];
    if (!main) return [];
    const stem = edition(main);
    const others = [...new Set(played)].filter(
        page => page !== main && (edition(page) === stem || page.startsWith(`${main}/`))
    );

    const pages = [main, ...others.slice(0, 2)];
    const facts = await lolFacts([...new Set([...pages, edition(main)])]);
    const table = (page: string): Table => {
        const placed = placings(facts, page, main);
        const of = (team: string): LolFact | undefined => placed.find(f => f.team === team);
        const rank = (team: string): number => Number(of(team)?.place) || Infinity;
        const games = matches
            .filter(m => m.page === page)
            .flatMap(m => lolGame(m, league, logos) ?? [])
            .filter(g => g.state === 'post');
        const rows = [...new Set(games.flatMap(g => [g.home.name, g.away.name]))]
            .map(name => {
                const own = games.filter(g => g.home.name === name || g.away.name === name);
                const wins = own.filter(g => (g.home.name === name ? g.home : g.away).winner).length;
                return { name, wins, losses: own.length - wins };
            })
            // Final placings first where they exist, since a bracket is not won on the count of wins
            .sort((a, b) => rank(a.name) - rank(b.name) || b.wins - a.wins || a.losses - b.losses)
            .map(({ name, wins, losses }) => ({
                name,
                logo: logos[name],
                place: of(name)?.placing,
                prize:
                    rank(name) <= 5 && amountOf(of(name)?.prize)
                        ? amountText(amountOf(of(name)?.prize), of(name)?.unit)
                        : undefined,
                values: [String(wins), String(losses), `${Math.round((wins / (wins + losses)) * 100)}%`],
                form: formOf(games, name)
            }));
        return {
            name: page.replaceAll('/', ' · '),
            rows,
            minor: page !== main,
            facts: stageFacts(matches, page, facts, placed)
        };
    };

    return pages.map(table).filter(t => t.rows.length);
}

// ---- Dota 2: OpenDota ----

interface DotaMatch {
    match_id?: number;
    series_id?: number;
    /** 0 a single game, 1 best of three, 2 best of five. */
    series_type?: number;
    start_time?: number;
    duration?: number;
    radiant_team_id?: number;
    dire_team_id?: number;
    radiant_name?: string;
    dire_name?: string;
    radiant_score?: number;
    dire_score?: number;
    radiant_win?: boolean;
    league_name?: string;
}

interface DotaTeam {
    team_id?: number;
    logo_url?: string | null;
}

const DOTA = 'https://api.opendota.com/api';

interface Series extends Game {
    tournament: string;
    logos: Array<[string, string | undefined]>;
}

/** The last few hundred games, a hundred at a time. */
async function dotaMatches(onPart?: (matches: DotaMatch[]) => void): Promise<DotaMatch[]> {
    const all: DotaMatch[] = [];
    for (let page = 0; page < 3; page++) {
        const before = all.at(-1)?.match_id;
        try {
            all.push(
                ...(await getJson<DotaMatch[]>(`${DOTA}/proMatches${before ? `?less_than_match_id=${before}` : ''}`))
            );
        } catch (error) {
            if (!page) throw error;
            break;
        }
        if (!page) onPart?.(all);
    }
    return all;
}

/** The source lists single games, so those of one series are put back together. */
async function dotaSeries(onPart?: OnPart): Promise<Series[]> {
    const [matches, teams] = await Promise.all([
        dotaMatches(part => {
            onPart?.(seriesOf(part, []));
        }),
        // Only the logos come from here, so the matches show without it
        getJson<DotaTeam[]>(`${DOTA}/teams`).catch(() => [])
    ]);
    return seriesOf(matches, teams);
}

function seriesOf(matches: DotaMatch[], teams: DotaTeam[]): Series[] {
    const logos = new Map(teams.map(t => [t.team_id, t.logo_url ?? undefined]));
    const series = new Map<number, DotaMatch[]>();
    for (const m of matches) {
        if (!m.radiant_name || !m.dire_name || !m.start_time) continue;
        const id = m.series_id || m.match_id || 0;
        series.set(id, [...(series.get(id) ?? []), m]);
    }
    return [...series.values()].map(games => {
        games.sort((a, b) => (a.start_time ?? 0) - (b.start_time ?? 0));
        const first = games[0] as DotaMatch;
        const last = games.at(-1) as DotaMatch;
        const names = [first.radiant_name as string, first.dire_name as string] as const;
        const winnerOf = (m: DotaMatch): string | undefined => (m.radiant_win ? m.radiant_name : m.dire_name);
        const wins = names.map(name => games.filter(m => winnerOf(m) === name).length) as [number, number];
        // 0 is a single game, 1 is best of three, 2 is best of five
        const bestOf = first.series_type === 2 ? 5 : first.series_type === 1 ? 3 : 1;
        const decided = Math.max(...wins) > bestOf / 2;
        // Undecided and recent means the next game is still to come
        const open = !decided && Date.now() / 1000 - (last.start_time ?? 0) < 3 * 3600;
        const sideLogos: Array<[string, string | undefined]> = [
            [names[0], logos.get(first.radiant_team_id)],
            [names[1], logos.get(first.dire_team_id)]
        ];
        const side = (i: 0 | 1): Side => ({
            name: names[i],
            logo: sideLogos[i]?.[1],
            score: String(wins[i]),
            winner: !open && wins[i] > wins[i === 0 ? 1 : 0]
        });
        const tournament = first.league_name?.trim() || 'Other games';
        return {
            tournament,
            logos: sideLogos,
            at: new Date((first.start_time ?? 0) * 1000),
            state: open ? 'in' : 'post',
            info: [tournament, `Best of ${bestOf}`],
            played: true,
            home: side(0),
            away: side(1),
            details: {
                label: `Games (${games.length})`,
                lines: games.map(
                    (m, i) =>
                        `${i + 1}. ${winnerOf(m)} won, kills ${m.radiant_score ?? '?'}–${m.dire_score ?? '?'}, ${Math.round((m.duration ?? 0) / 60)} min`
                )
            },
            link: last.match_id
                ? { label: 'Match stats', url: `https://www.opendota.com/matches/${last.match_id}` }
                : undefined
        };
    });
}

/** Tables for the three tournaments with the most recent series. */
async function dotaTables(): Promise<Table[]> {
    const all = (await dotaSeries()).filter(g => g.state === 'post');
    const tournaments = new Map<string, Series[]>();
    for (const g of all) tournaments.set(g.tournament, [...(tournaments.get(g.tournament) ?? []), g]);
    return [...tournaments]
        .sort(([, a], [, b]) => b.length - a.length)
        .slice(0, 3)
        .map(([name, games], i) => {
            const logos = new Map(games.flatMap(g => g.logos));
            const latest = Math.max(...games.map(g => +g.at));
            const rows = [...logos.keys()]
                .map(team => {
                    const own = games.filter(g => g.home.name === team || g.away.name === team);
                    const wins = own.filter(g => (g.home.name === team ? g.home : g.away).winner).length;
                    return { team, wins, losses: own.length - wins };
                })
                .sort((a, b) => b.wins - a.wins || a.losses - b.losses)
                .map(({ team, wins, losses }) => ({
                    name: team,
                    logo: logos.get(team),
                    values: [String(wins), String(losses), `${Math.round((wins / (wins + losses)) * 100)}%`],
                    form: formOf(games, team)
                }));
            return {
                name,
                rows,
                minor: i > 0,
                facts: [`Recent series only, last on ${dateText.format(latest)}`]
            };
        });
}

// ---- Bundesliga: OpenLigaDB ----

const LIGA = 'https://api.openligadb.de';

interface LigaTeam {
    teamName?: string;
    teamIconUrl?: string;
}

interface LigaMatch {
    matchDateTimeUTC?: string;
    matchIsFinished?: boolean;
    group?: { groupName?: string };
    location?: { locationStadium?: string | null } | null;
    team1?: LigaTeam;
    team2?: LigaTeam;
    matchResults?: Array<{ resultTypeID?: number; pointsTeam1?: number; pointsTeam2?: number }>;
    goals?: Array<{
        goalGetterName?: string | null;
        matchMinute?: number | null;
        scoreTeam1?: number;
        scoreTeam2?: number;
    }>;
}

/** Where contributors' logos may come from: the hosts in public/_headers, which blocks every other. */
const LOGO_HOSTS =
    /^https:\/\/(upload\.wikimedia\.org|img\.uefa\.com|(mediadb|derivates)\.kicker\.de|assets\.dfb\.de|api\.fifa\.com|i\.imgur\.com)\//;
/** English Wikipedia's articles for those it does not find by their German name. */
const LOGO_PAGES: Record<string, string | undefined> = {
    'Ferencváros Budapest': 'Ferencvárosi TC',
    'Sparta Prag': 'AC Sparta Prague',
    Südafrika: 'South Africa'
};

/** The logo if it can be shown; without one it is looked up on Wikipedia. Some come as plain http. */
function ligaLogo(team: LigaTeam | undefined): Pick<Side, 'logo' | 'page'> {
    const url = team?.teamIconUrl?.replace(/^http:/, 'https:');
    return { logo: url && LOGO_HOSTS.test(url) ? url : undefined, page: LOGO_PAGES[team?.teamName ?? ''] };
}

async function ligaGames(league: League): Promise<Game[]> {
    const matches = await getJson<LigaMatch[]>(`${LIGA}/getmatchdata/${league.liga}/${league.season ?? season()}`);
    return matches.flatMap((m): Game[] => {
        const at = new Date(m.matchDateTimeUTC ?? '');
        const home = m.team1?.teamName;
        const away = m.team2?.teamName;
        if (!home || !away || Number.isNaN(at.getTime())) return [];
        const done = m.matchIsFinished === true;
        const age = Date.now() - at.getTime();
        if (!done && age >= 3 * 3_600_000) return [];
        const state = done ? 'post' : age > 0 ? 'in' : 'pre';
        // Type 2 is the result at full time; during a match the last entry is the latest score
        const result = m.matchResults?.find(r => r.resultTypeID === 2) ?? m.matchResults?.at(-1);
        const a = state === 'pre' ? undefined : result?.pointsTeam1;
        const b = state === 'pre' ? undefined : result?.pointsTeam2;
        const side = (name: string, team: LigaTeam | undefined, own?: number, other?: number): Side => ({
            name,
            ...ligaLogo(team),
            score: own === undefined ? '' : String(own),
            winner: done && own !== undefined && other !== undefined && own > other
        });
        return [
            {
                at,
                state,
                info: [m.group?.groupName ?? '', m.location?.locationStadium ?? ''].filter(Boolean),
                played: a !== undefined && b !== undefined,
                home: side(home, m.team1, a, b),
                away: side(away, m.team2, b, a),
                details: goalList(m),
                link: done ? undefined : league.watch
            }
        ];
    });
}

function goalList(m: LigaMatch): Game['details'] {
    const lines = (m.goals ?? []).flatMap(g =>
        g.goalGetterName ? [`${g.matchMinute ?? '?'}' ${g.goalGetterName} (${g.scoreTeam1}–${g.scoreTeam2})`] : []
    );
    return lines.length ? { label: `Goals (${lines.length})`, lines } : undefined;
}

interface LigaRow extends LigaTeam {
    matches?: number;
    won?: number;
    draw?: number;
    lost?: number;
    goalDiff?: number;
    points?: number;
}

async function ligaTable(league: League): Promise<Table[]> {
    const [teams, games] = await Promise.all([
        getJson<LigaRow[]>(`${LIGA}/getbltable/${league.liga}/${league.season ?? season()}`),
        ligaGames(league)
    ]);
    const rows = teams.map(t => ({
        name: t.teamName ?? '?',
        ...ligaLogo(t),
        values: [t.matches, t.won, t.draw, t.lost, t.goalDiff, t.points].map(v => String(v ?? '-')),
        form: formOf(games, t.teamName ?? '')
    }));
    return rows.length ? [{ name: league.name, rows }] : [];
}

// ---- Allsvenskan: TheSportsDB ----

/** The public key for free use; its answers are cut short. */
const SPORTSDB = 'https://www.thesportsdb.com/api/v1/json/123';
const ALLSVENSKAN = 4347;

interface SdbEvent {
    idEvent?: string;
    strTimestamp?: string;
    strStatus?: string;
    strVenue?: string;
    intRound?: string;
    strHomeTeam?: string;
    strAwayTeam?: string;
    strHomeTeamBadge?: string;
    strAwayTeamBadge?: string;
    intHomeScore?: string | null;
    intAwayScore?: string | null;
}

interface SdbRow {
    strTeam?: string;
    strBadge?: string;
    intPlayed?: string;
    intWin?: string;
    intDraw?: string;
    intLoss?: string;
    intGoalDifference?: string;
    intPoints?: string;
}

/** The season follows the calendar year; early in the year the last one is still the latest. */
async function sdbStandings(): Promise<{ year: number; table: SdbRow[] }> {
    const now = new Date().getFullYear();
    for (const year of [now, now - 1]) {
        const { table } = await getJson<{ table?: SdbRow[] | null }>(
            `${SPORTSDB}/lookuptable.php?l=${ALLSVENSKAN}&s=${year}`
        );
        if (table?.length) return { year, table };
    }
    return { year: now, table: [] };
}

/** The latest three rounds, plus whatever was played or is next, such as the play-off. */
async function sdbGames(league: League): Promise<Game[]> {
    const { year, table } = await sdbStandings();
    const round = Number(table[0]?.intPlayed) || 1;
    const paths = [
        ...[round, round - 1, round - 2]
            .filter(r => r > 0)
            .map(r => `eventsround.php?id=${ALLSVENSKAN}&r=${r}&s=${year}`),
        `eventspastleague.php?id=${ALLSVENSKAN}`,
        `eventsnextleague.php?id=${ALLSVENSKAN}`
    ];
    const answers = await Promise.all(
        paths.map(path => getJson<{ events?: SdbEvent[] | null }>(`${SPORTSDB}/${path}`))
    );
    const events = new Map(answers.flatMap(a => a.events ?? []).map(e => [e.idEvent, e]));
    return [...events.values()].flatMap((e): Game[] => {
        const at = new Date(`${e.strTimestamp ?? ''}Z`);
        const home = e.strHomeTeam;
        const away = e.strAwayTeam;
        if (!home || !away || Number.isNaN(at.getTime())) return [];
        const a = e.intHomeScore;
        const b = e.intAwayScore;
        const played = a != null && b != null;
        const age = Date.now() - at.getTime();
        const state = age < 0 ? 'pre' : age < 2 * 3_600_000 ? 'in' : 'post';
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
                home: side(home, e.strHomeTeamBadge, a ?? '', b ?? ''),
                away: side(away, e.strAwayTeamBadge, b ?? '', a ?? ''),
                link: state === 'post' ? undefined : league.watch
            }
        ];
    });
}

/** A club's name without the letters and accents that the two sources write differently. */
const club = (name: string): string =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/\b(ik|if|ifk|fk|bk|ff|aif|is|sk)\b/g, '')
        .trim();

/** The whole table as Wikipedia has it: rank, team, then P W D L +/- Pts. Empty before the season starts. */
async function wikiTable(year: number): Promise<Array<{ name: string; values: string[] }>> {
    const { parse } = await getJson<{ parse?: { text?: string } }>(
        `https://en.wikipedia.org/w/api.php?action=parse&page=${year}_Allsvenskan&prop=text&format=json&formatversion=2&origin=*&redirects=1`
    );
    // A parsed document runs nothing, and only its text is read
    const page = new DOMParser().parseFromString(parse?.text ?? '', 'text/html');
    for (const table of page.querySelectorAll('table.wikitable')) {
        const [head, ...body] = [...table.querySelectorAll('tr')].map(row =>
            [...row.querySelectorAll('th, td')].map(cell => cell.textContent.trim())
        );
        const columns = ['Team', 'Pld', 'W', 'D', 'L', 'GD', 'Pts'].map(label =>
            (head ?? []).findIndex(text => text.startsWith(label))
        );
        if (columns.includes(-1)) continue;
        const rows = body.flatMap(cells => {
            const [name, ...values] = columns.map(i => cells[i] ?? '');
            // Marks such as "(C)" for champions follow the name
            return name ? [{ name: name.replace(/\s*\([A-Z, ]+\)$/, ''), values }] : [];
        });
        return rows.some(row => Number(row.values[0]) > 0) ? rows : [];
    }
    return [];
}

/** Wikipedia for every team; the free sports source, which only gives five, for their logos. */
async function sdbTable(league: League): Promise<Table[]> {
    const { year, table } = await sdbStandings();
    const [games, full] = await Promise.all([sdbGames(league), wikiTable(year).catch(() => [])]);
    const logos = new Map<string, string | undefined>([
        ...games.flatMap(g => [g.home, g.away]).map(side => [side.name, side.logo] as const),
        ...table.map(t => [t.strTeam ?? '', t.strBadge] as const)
    ]);
    // The matches' spelling, so that picking a team in the table finds them
    const known = (name: string): string =>
        [...logos.keys()].find(other => {
            const a = club(name);
            const b = club(other);
            return !!a && !!b && (a.includes(b) || b.includes(a));
        }) ?? name;

    const source = full.length
        ? full
        : table.map(t => ({
              name: t.strTeam ?? '?',
              values: [t.intPlayed, t.intWin, t.intDraw, t.intLoss, t.intGoalDifference, t.intPoints].map(v => v ?? '-')
          }));
    const rows = source.map(({ name, values }) => {
        const team = known(name);
        return { name: team, logo: logos.get(team), values, form: formOf(games, team) };
    });
    return rows.length ? [{ name: `${league.name} ${year}`, rows }] : [];
}

/** Every competition of one sport, two weeks each way, each match named after its own. */
async function latestOf(sport: SportId, onPart?: OnPart): Promise<Game[]> {
    const leagues = LEAGUES.filter(l => l.sport === sport && !l.id.endsWith('-latest'));
    const soFar: Game[] = [];
    const answers = await Promise.allSettled(
        leagues.map(async league => {
            const games = (await fetchGames(league))
                .filter(g => Math.abs(+g.at - Date.now()) < 14 * 86_400_000)
                .map(g => ({ ...g, info: [league.name, ...g.info] }));
            soFar.push(...games);
            onPart?.(soFar);
            return games;
        })
    );
    if (answers.every(a => a.status === 'rejected')) throw new Error('No source answered');
    return answers.flatMap(a => (a.status === 'fulfilled' ? a.value : []));
}

// ---- Baseball: MLB Stats API ----

const MLB = 'https://statsapi.mlb.com/api/v1';

const mlbLogo = (id: number | undefined): string | undefined =>
    id ? `https://www.mlbstatic.com/team-logos/${id}.svg` : undefined;

interface MlbSide {
    team?: { id?: number; name?: string };
    score?: number;
    isWinner?: boolean;
}

interface MlbGame {
    gamePk?: number;
    gameDate?: string;
    seriesDescription?: string;
    venue?: { name?: string };
    status?: { abstractGameState?: string; detailedState?: string };
    teams?: { home?: MlbSide; away?: MlbSide };
}

async function mlbGames(): Promise<Game[]> {
    // Far enough back to still show the post-season during the winter
    const { dates = [] } = await getJson<{ dates?: Array<{ games?: MlbGame[] }> }>(
        `${MLB}/schedule?sportId=1&startDate=${day(-60)}&endDate=${day(30)}`
    );
    return dates.flatMap(d =>
        (d.games ?? []).flatMap((game): Game[] => {
            const at = new Date(game.gameDate ?? '');
            const phase = game.status?.abstractGameState;
            const state = phase === 'Final' ? 'post' : phase === 'Live' ? 'in' : 'pre';
            const side = (s: MlbSide | undefined): Side | undefined =>
                s?.team?.name
                    ? {
                          name: s.team.name,
                          logo: mlbLogo(s.team.id),
                          score: String(s.score ?? ''),
                          winner: s.isWinner === true
                      }
                    : undefined;
            const home = side(game.teams?.home);
            const away = side(game.teams?.away);
            if (!home || !away || Number.isNaN(at.getTime())) return [];
            // Postponed games are closed without a score
            if (state === 'post' && home.score === '') return [];
            return [
                {
                    at,
                    state,
                    info: [
                        game.seriesDescription ?? '',
                        game.venue?.name ?? '',
                        game.status?.detailedState ?? ''
                    ].filter(Boolean),
                    played: state !== 'pre' && home.score !== '',
                    home,
                    away,
                    link: game.gamePk
                        ? {
                              label: state === 'in' ? 'Follow live' : 'Gameday',
                              url: `https://www.mlb.com/gameday/${game.gamePk}`
                          }
                        : undefined
                }
            ];
        })
    );
}

interface MlbRecord {
    division?: { name?: string };
    teamRecords?: Array<{
        team?: { id?: number; name?: string };
        wins?: number;
        losses?: number;
        winningPercentage?: string;
        streak?: { streakCode?: string };
    }>;
}

async function mlbTable(): Promise<Table[]> {
    const { records = [] } = await getJson<{ records?: MlbRecord[] }>(
        `${MLB}/standings?leagueId=103,104&hydrate=division`
    );
    return records.map(record => ({
        name: record.division?.name ?? 'MLB',
        rows: (record.teamRecords ?? []).map(t => {
            // "W3" is three wins in a row
            const streak = /^([WL])(\d+)$/.exec(t.streak?.streakCode ?? '');
            return {
                name: t.team?.name ?? '?',
                logo: mlbLogo(t.team?.id),
                values: [String(t.wins ?? '-'), String(t.losses ?? '-'), t.winningPercentage ?? '-'],
                form: streak ? Array<Result>(Math.min(Number(streak[2]), 5)).fill(streak[1] as Result) : []
            };
        })
    }));
}

export function fetchGames(league: League, onPart?: OnPart): Promise<Game[]> {
    if (league.games) return league.games(league, onPart);
    // Some have only a table
    if (league.tables) return Promise.resolve([]);
    if (league.sport === 'lol') {
        return lolMatches(league).then(matches => {
            const logos = savedLogos();
            return matches.flatMap(m => lolGame(m, league, logos) ?? []);
        });
    }
    if (league.sport === 'dota') return dotaSeries(onPart);
    if (league.sport === 'football') return league.liga ? ligaGames(league) : sdbGames(league);
    return mlbGames();
}

export function fetchStandings(league: League): Promise<Table[]> {
    if (!league.columns.length) return Promise.resolve([]);
    if (league.tables) return league.tables(league);
    if (league.games) return Promise.resolve([]);
    if (league.sport === 'lol') return lolTable(league);
    if (league.sport === 'dota') return dotaTables();
    if (league.sport === 'football') return league.liga ? ligaTable(league) : sdbTable(league);
    return mlbTable();
}
