/** Matches and tables from free services that let a browser read them without a key. */
import { readRecord, writeJson } from '../../core/storage';

export const SPORTS = [
    { id: 'lol', name: 'League of Legends', section: 'esports' },
    { id: 'dota', name: 'Dota 2', section: 'esports' },
    { id: 'football', name: 'Football', section: 'sports' },
    { id: 'baseball', name: 'Baseball', section: 'sports' }
] as const;
export type SportId = (typeof SPORTS)[number]['id'];

export interface Link {
    label: string;
    url: string;
}

export interface League {
    id: string;
    name: string;
    sport: SportId;
    /** Column headings of the standings; none when the source has no table. */
    columns: readonly string[];
    /** One or two sentences on what it is. */
    about: string;
    /** Where to watch or follow it. */
    watch: Link;
    /** Leaguepedia page names that belong to it, as LIKE patterns, and how many days of them to ask for. */
    pages?: readonly string[];
    days?: number;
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

const LOL_LEAGUES: readonly League[] = [
    lol('LEC', 'Europe’s top league, started in 2013 as the EU LCS. 10 teams, and up to 562,000 viewers at once in spring 2026.'),
    lol('LCK', 'South Korea’s league, running since 2012 and home of T1. 10 teams, and a peak of 1.56 million viewers in 2026, the most of any league here.'),
    lol('LPL', 'China’s league, running since 2013. Most fans watch on Chinese platforms, which are not counted: elsewhere it peaked at 177,000 in 2026.'),
    lol('LCS', 'North America’s league, running since 2013. 8 teams in 2026, and its summer final drew 279,000 viewers, the most since 2022.'),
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
    {
        id: 'dota-pro',
        name: 'Pro matches',
        about: 'The latest professional Dota 2 games from tournaments around the world.',
        sport: 'dota',
        columns: [],
        watch: { label: 'Live Dota 2 on Twitch', url: 'https://www.twitch.tv/directory/category/dota-2' }
    },
    {
        id: 'bl1',
        name: 'Bundesliga',
        about: 'Germany’s top football league since 1963. 18 clubs, and 41,562 fans at the average match in 2025/26.',
        sport: 'football',
        columns: ['P', 'W', 'D', 'L', '+/-', 'Pts'],
        watch: { label: 'Bundesliga match centre', url: 'https://www.bundesliga.com/en/bundesliga/matchday' }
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
    score: string;
    winner: boolean;
}

export interface Game {
    at: Date;
    state: 'pre' | 'in' | 'post';
    /** Short facts: the round, the format, the stadium. */
    info: string[];
    /** Whether the score means anything. */
    played: boolean;
    home: Side;
    away: Side;
    goals?: string[] | undefined;
    link?: Link | undefined;
}

export type Result = 'W' | 'D' | 'L';

export interface Row {
    name: string;
    logo?: string | undefined;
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
    /** Whether it is over, the winner and the money, as far as the source knows. */
    facts?: string[];
}

/** Long enough that clicking between leagues asks only once. */
const CACHE_MS = 60_000;
const cache = new Map<string, { at: number; data: Promise<unknown> }>();

async function request<T>(url: string): Promise<T> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as T;
}

function getJson<T>(url: string): Promise<T> {
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.data as Promise<T>;
    const data = request<T>(url);
    cache.set(url, { at: Date.now(), data });
    // A failure is not worth remembering
    data.catch(() => cache.delete(url));
    return data;
}

export const forget = (): void => {
    cache.clear();
};

const day = (daysFromNow: number): string => new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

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

const LOL_KEY = 'everything:scoreboard:lol:v2';
/** Leaguepedia allows very few requests, so answers are kept across visits. */
const LOL_MS = 10 * 60_000;

async function lolMatches(league: League): Promise<LolMatch[]> {
    const stored = readRecord(LOL_KEY) as Partial<Record<string, { at: number; matches: LolMatch[] }>>;
    const hit = stored[league.id];
    if (hit && Array.isArray(hit.matches) && Date.now() - hit.at < LOL_MS) return hit.matches;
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
    try {
        const answer = await getJson<{ cargoquery?: Array<{ title: LolMatch }> }>(
            `https://lol.fandom.com/api.php?${query.toString()}`
        );
        // A refusal comes back as 200 with an error instead of rows
        if (!answer.cargoquery) {
            forget();
            throw new Error('Leaguepedia limit');
        }
        const matches = answer.cargoquery.map(row => row.title);
        writeJson(LOL_KEY, { ...stored, [league.id]: { at: Date.now(), matches } });
        return matches;
    } catch (error) {
        // Old matches beat none
        if (hit && Array.isArray(hit.matches)) return hit.matches;
        throw error;
    }
}

const LOGO_KEY = 'everything:scoreboard:logos:v1';

interface LogoAnswer {
    query?: {
        normalized?: Array<{ from: string; to: string }>;
        redirects?: Array<{ from: string; to: string }>;
        pages?: Record<string, { title?: string; imageinfo?: Array<{ thumburl?: string }> }>;
    };
}

/** Team name to logo address. The wiki refuses guessed addresses, so it is asked for them, 50 at a time. */
async function lolLogos(matches: LolMatch[]): Promise<Map<string, string>> {
    const stored = readRecord(LOGO_KEY) as Record<string, string>;
    const teams = [...new Set(matches.flatMap(m => [m.t1 ?? '', m.t2 ?? '']))]
        .filter(name => name && name !== 'TBD' && !stored[name])
        .sort();
    const file = (team: string): string => `File:${team}logo square.png`;
    try {
        for (let i = 0; i < teams.length; i += 50) {
            const batch = teams.slice(i, i + 50);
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
            const { query: found } = await getJson<LogoAnswer>(`https://lol.fandom.com/api.php?${query.toString()}`);
            const renamed = new Map(
                [...(found?.normalized ?? []), ...(found?.redirects ?? [])].map(r => [r.from, r.to])
            );
            const urls = new Map(Object.values(found?.pages ?? {}).map(p => [p.title, p.imageinfo?.[0]?.thumburl]));
            for (const team of batch) {
                // A title may be tidied first and then redirected
                let title = file(team);
                title = renamed.get(title) ?? title;
                title = renamed.get(title) ?? title;
                const url = urls.get(title);
                if (url) stored[team] = url;
            }
        }
        writeJson(LOGO_KEY, stored);
    } catch {
        // Initials stand in until the wiki answers again
    }
    return new Map(Object.entries(stored));
}

function lolGame(m: LolMatch, league: League, logos: Map<string, string>): Game | undefined {
    const at = new Date(`${(m.start ?? '').replace(' ', 'T')}Z`);
    if (!m.t1 || !m.t2 || Number.isNaN(at.getTime())) return undefined;
    const done = m.winner === '1' || m.winner === '2';
    // Without a winner a past start means it is being played, unless it is so old that it never was
    const age = Date.now() - at.getTime();
    if (!done && age > 6 * 3_600_000) return undefined;
    const side = (name: string, score: string | undefined, number: string): Side => ({
        name,
        logo: logos.get(name),
        score: score ?? '',
        winner: m.winner === number
    });
    return {
        at,
        state: done ? 'post' : age > 0 ? 'in' : 'pre',
        // Matches from everywhere need the league's name too
        info: [
            m.page?.split('/').slice(league.columns.length ? 1 : 0).join(' · ') ?? '',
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

const FACTS_KEY = 'everything:scoreboard:facts:v3';
/** End dates and prize money hardly move, and every question counts against the wiki's limit. */
const FACTS_MS = 86_400_000;

/** Each page's end date, prize pool and winner. Nothing when the wiki cannot say. */
async function lolFacts(pages: string[]): Promise<LolFact[]> {
    const id = pages.join('|');
    const stored = readRecord(FACTS_KEY) as Partial<Record<string, { at: number; facts: LolFact[] }>>;
    const hit = stored[id];
    if (hit && Array.isArray(hit.facts) && Date.now() - hit.at < FACTS_MS) return hit.facts;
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
        if (!cargoquery) {
            forget();
            return hit?.facts ?? [];
        }
        const facts = cargoquery.map(row => row.title);
        writeJson(FACTS_KEY, { ...stored, [id]: { at: Date.now(), facts } });
        return facts;
    } catch {
        return hit?.facts ?? [];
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
    const logos = await lolLogos(matches);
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
                logo: logos.get(name),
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

const DOTA = 'https://api.opendota.com/api';

/** Single maps that have been played; the score is kills. */
async function dotaGames(): Promise<Game[]> {
    const [matches, teams] = await Promise.all([
        getJson<DotaMatch[]>(`${DOTA}/proMatches`),
        // Only the logos come from here, so the matches show without it
        getJson<Array<{ team_id?: number; logo_url?: string | null }>>(`${DOTA}/teams`).catch(() => [])
    ]);
    const logos = new Map(teams.map(t => [t.team_id, t.logo_url ?? undefined]));
    return matches.flatMap((m): Game[] => {
        if (!m.radiant_name || !m.dire_name || !m.start_time) return [];
        const side = (name: string, id: number | undefined, kills: number | undefined, winner: boolean): Side => ({
            name,
            logo: logos.get(id),
            score: String(kills ?? ''),
            winner
        });
        return [
            {
                at: new Date(m.start_time * 1000),
                state: 'post',
                info: [m.league_name?.trim() ?? '', m.duration ? `${Math.round(m.duration / 60)} min` : ''].filter(
                    Boolean
                ),
                played: true,
                home: side(m.radiant_name, m.radiant_team_id, m.radiant_score, m.radiant_win === true),
                away: side(m.dire_name, m.dire_team_id, m.dire_score, m.radiant_win === false),
                link: m.match_id
                    ? { label: 'Match stats', url: `https://www.opendota.com/matches/${m.match_id}` }
                    : undefined
            }
        ];
    });
}

// ---- Bundesliga: OpenLigaDB ----

const LIGA = 'https://api.openligadb.de';
/** The season is named after the year it starts in, in July. */
const season = (): number => new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);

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

async function ligaGames(league: League): Promise<Game[]> {
    const matches = await getJson<LigaMatch[]>(`${LIGA}/getmatchdata/bl1/${season()}`);
    return matches.flatMap((m): Game[] => {
        const at = new Date(m.matchDateTimeUTC ?? '');
        const home = m.team1?.teamName;
        const away = m.team2?.teamName;
        if (!home || !away || Number.isNaN(at.getTime())) return [];
        const done = m.matchIsFinished === true;
        const age = Date.now() - at.getTime();
        const state = done ? 'post' : age > 0 && age < 3 * 3_600_000 ? 'in' : 'pre';
        // Type 2 is the result at full time; during a match the last entry is the latest score
        const result = m.matchResults?.find(r => r.resultTypeID === 2) ?? m.matchResults?.at(-1);
        const a = state === 'pre' ? undefined : result?.pointsTeam1;
        const b = state === 'pre' ? undefined : result?.pointsTeam2;
        const side = (name: string, team: LigaTeam | undefined, own?: number, other?: number): Side => ({
            name,
            logo: team?.teamIconUrl,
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
                goals: (m.goals ?? []).flatMap(g =>
                    g.goalGetterName
                        ? [`${g.matchMinute ?? '?'}' ${g.goalGetterName} (${g.scoreTeam1}–${g.scoreTeam2})`]
                        : []
                ),
                link: done ? undefined : league.watch
            }
        ];
    });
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
        getJson<LigaRow[]>(`${LIGA}/getbltable/bl1/${season()}`),
        ligaGames(league)
    ]);
    const rows = teams.map(t => ({
        name: t.teamName ?? '?',
        logo: t.teamIconUrl,
        values: [t.matches, t.won, t.draw, t.lost, t.goalDiff, t.points].map(v => String(v ?? '-')),
        form: formOf(games, t.teamName ?? '')
    }));
    return rows.length ? [{ name: league.name, rows }] : [];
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
            return [
                {
                    at,
                    state,
                    info: [game.seriesDescription ?? '', game.venue?.name ?? '', game.status?.detailedState ?? ''].filter(
                        Boolean
                    ),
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

export function fetchGames(league: League): Promise<Game[]> {
    if (league.sport === 'lol') {
        return lolMatches(league).then(async matches => {
            const logos = await lolLogos(matches);
            return matches.flatMap(m => lolGame(m, league, logos) ?? []);
        });
    }
    if (league.sport === 'dota') return dotaGames();
    if (league.sport === 'football') return ligaGames(league);
    return mlbGames();
}

export function fetchStandings(league: League): Promise<Table[]> {
    if (!league.columns.length) return Promise.resolve([]);
    if (league.sport === 'lol') return lolTable(league);
    if (league.sport === 'football') return ligaTable(league);
    return mlbTable();
}
