/** Matches and tables from free services that let a browser read them without a key. */
import { readRecord, writeJson } from '../../core/storage';

export const SPORTS = [
    { id: 'lol', name: 'League of Legends', section: 'esports' },
    { id: 'dota', name: 'Dota 2', section: 'esports' },
    { id: 'football', name: 'Football', section: 'sports' },
    { id: 'baseball', name: 'Baseball', section: 'sports' }
] as const;
export type SportId = (typeof SPORTS)[number]['id'];

export const VIEWS = ['overview', 'standings', 'upcoming', 'results'] as const;
export type View = (typeof VIEWS)[number];

export interface League {
    id: string;
    name: string;
    sport: SportId;
    /** Column headings of the standings. */
    columns: readonly string[];
    /** What the source can answer for this league. */
    views: readonly View[];
}

const lol = (name: string): League => ({
    id: name.toLowerCase(),
    name,
    sport: 'lol',
    columns: ['W', 'L'],
    views: VIEWS
});

export const LEAGUES: readonly League[] = [
    lol('LEC'),
    lol('LCK'),
    lol('LPL'),
    lol('LCS'),
    { id: 'dota-pro', name: 'Pro matches', sport: 'dota', columns: [], views: ['overview', 'results'] },
    { id: 'bl1', name: 'Bundesliga', sport: 'football', columns: ['P', 'W', 'D', 'L', '+/-', 'Pts'], views: VIEWS },
    { id: 'mlb', name: 'MLB', sport: 'baseball', columns: ['W', 'L', 'Pct'], views: VIEWS }
];

export interface Side {
    name: string;
    score: string;
    winner: boolean;
}

export interface Game {
    league: string;
    at: Date;
    state: 'pre' | 'in' | 'post';
    /** A short note, such as "Final", "Postponed" or a tournament's name. */
    status: string;
    /** Whether the score means anything. */
    played: boolean;
    home: Side;
    away: Side;
}

export interface Table {
    name: string;
    rows: Array<{ name: string; values: string[] }>;
}

/** Long enough that clicking between views asks only once. */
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

// ---- League of Legends: Leaguepedia ----

interface LolMatch {
    t1?: string;
    t2?: string;
    start?: string;
    winner?: string;
    s1?: string;
    s2?: string;
    page?: string;
}

const LOL_KEY = 'everything:scoreboard:lol:v1';
/** Leaguepedia allows very few requests, so answers are kept across visits. */
const LOL_MS = 10 * 60_000;

async function lolMatches(leagues: string[], since: string): Promise<LolMatch[]> {
    const id = leagues.join();
    const stored = readRecord(LOL_KEY) as Partial<Record<string, { at: number; matches: LolMatch[] }>>;
    const hit = stored[id];
    if (hit && Array.isArray(hit.matches) && Date.now() - hit.at < LOL_MS) return hit.matches;
    const names = leagues.map(l => `MS.OverviewPage LIKE "${l.toUpperCase()}/%"`).join(' OR ');
    const query = new URLSearchParams({
        action: 'cargoquery',
        format: 'json',
        origin: '*',
        tables: 'MatchSchedule=MS',
        fields: 'MS.Team1=t1,MS.Team2=t2,MS.DateTime_UTC=start,MS.Winner=winner,MS.Team1Score=s1,MS.Team2Score=s2,MS.OverviewPage=page',
        where: `(${names}) AND MS.DateTime_UTC >= "${since}"`,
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
        writeJson(LOL_KEY, { ...stored, [id]: { at: Date.now(), matches } });
        return matches;
    } catch (error) {
        // Old matches beat none
        if (hit && Array.isArray(hit.matches)) return hit.matches;
        throw error;
    }
}

const lolIds = LEAGUES.filter(l => l.sport === 'lol').map(l => l.id);

/** One league reaches far back for its table; all of them together stay recent, in one request. */
const lolFor = (leagues: League[]): Promise<LolMatch[]> =>
    leagues.length === 1
        ? lolMatches([(leagues[0] as League).id], day(-180))
        : lolMatches(lolIds, day(-30));

async function lolGames(leagues: League[]): Promise<Game[]> {
    return (await lolFor(leagues)).flatMap(m => {
        const at = new Date(`${(m.start ?? '').replace(' ', 'T')}Z`);
        if (!m.t1 || !m.t2 || Number.isNaN(at.getTime())) return [];
        const done = m.winner === '1' || m.winner === '2';
        // Without a winner a past start means it is being played, unless it is so old that it never was
        const age = Date.now() - at.getTime();
        if (!done && age > 12 * 3_600_000) return [];
        const state = done ? 'post' : age > 0 ? 'in' : 'pre';
        return [
            {
                league: m.page?.split('/')[0] ?? 'LoL',
                at,
                state,
                status: state === 'in' ? 'Live' : done ? 'Final' : '',
                played: done,
                home: { name: m.t1, score: m.s1 ?? '', winner: m.winner === '1' },
                away: { name: m.t2, score: m.s2 ?? '', winner: m.winner === '2' }
            }
        ];
    });
}

/** Counted from the latest regular season's finished matches; Leaguepedia's own tiebreakers are not applied. */
async function lolTable(league: League): Promise<Table[]> {
    const finished = (await lolFor([league])).filter(m => m.winner === '1' || m.winner === '2');
    const page = finished.find(m => !/playoff|final|qualifier|promotion/i.test(m.page ?? ''))?.page;
    const record = new Map<string, [number, number]>();
    for (const m of finished.filter(x => x.page === page)) {
        for (const [team, side] of [
            [m.t1, '1'],
            [m.t2, '2']
        ] as const) {
            if (!team) continue;
            const tally = record.get(team) ?? [0, 0];
            tally[m.winner === side ? 0 : 1]++;
            record.set(team, tally);
        }
    }
    const rows = [...record]
        .sort(([, a], [, b]) => b[0] - a[0] || a[1] - b[1])
        .map(([name, [wins, losses]]) => ({ name, values: [String(wins), String(losses)] }));
    return rows.length ? [{ name: page?.replaceAll('/', ' · ') ?? league.name, rows }] : [];
}

// ---- Dota 2: OpenDota ----

interface DotaMatch {
    start_time?: number;
    radiant_name?: string;
    dire_name?: string;
    radiant_score?: number;
    dire_score?: number;
    radiant_win?: boolean;
    league_name?: string;
}

/** Single maps that have been played; the score is kills. */
async function dotaGames(): Promise<Game[]> {
    const matches = await getJson<DotaMatch[]>('https://api.opendota.com/api/proMatches');
    return matches.flatMap(m =>
        m.radiant_name && m.dire_name && m.start_time
            ? [
                  {
                      league: m.league_name?.trim() ?? 'Dota 2',
                      at: new Date(m.start_time * 1000),
                      state: 'post' as const,
                      status: 'Kills',
                      played: true,
                      home: { name: m.radiant_name, score: String(m.radiant_score ?? ''), winner: m.radiant_win === true },
                      away: { name: m.dire_name, score: String(m.dire_score ?? ''), winner: m.radiant_win === false }
                  }
              ]
            : []
    );
}

// ---- Bundesliga: OpenLigaDB ----

const LIGA = 'https://api.openligadb.de';
/** The season is named after the year it starts in, in July. */
const season = (): number => new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0);

interface LigaMatch {
    matchDateTimeUTC?: string;
    matchIsFinished?: boolean;
    team1?: { teamName?: string };
    team2?: { teamName?: string };
    matchResults?: Array<{ resultTypeID?: number; pointsTeam1?: number; pointsTeam2?: number }>;
}

async function ligaGames(): Promise<Game[]> {
    const matches = await getJson<LigaMatch[]>(`${LIGA}/getmatchdata/bl1/${season()}`);
    return matches.flatMap(m => {
        const at = new Date(m.matchDateTimeUTC ?? '');
        const home = m.team1?.teamName;
        const away = m.team2?.teamName;
        if (!home || !away || Number.isNaN(at.getTime())) return [];
        const done = m.matchIsFinished === true;
        const age = Date.now() - at.getTime();
        const state = done ? 'post' : age > 0 && age < 3 * 3_600_000 ? 'in' : 'pre';
        // Type 2 is the result at full time; during a match the last entry is the latest score
        const result = m.matchResults?.find(r => r.resultTypeID === 2) ?? m.matchResults?.at(-1);
        const a = result?.pointsTeam1;
        const b = result?.pointsTeam2;
        const played = a !== undefined && b !== undefined && state !== 'pre';
        return [
            {
                league: 'Bundesliga',
                at,
                state,
                status: state === 'in' ? 'Live' : done ? 'Full time' : '',
                played,
                home: { name: home, score: played ? String(a) : '', winner: done && played && a > b },
                away: { name: away, score: played ? String(b) : '', winner: done && played && b > a }
            }
        ];
    });
}

interface LigaRow {
    teamName?: string;
    matches?: number;
    won?: number;
    draw?: number;
    lost?: number;
    goalDiff?: number;
    points?: number;
}

async function ligaTable(): Promise<Table[]> {
    const teams = await getJson<LigaRow[]>(`${LIGA}/getbltable/bl1/${season()}`);
    const rows = teams.map(t => ({
        name: t.teamName ?? '?',
        values: [t.matches, t.won, t.draw, t.lost, t.goalDiff, t.points].map(v => String(v ?? '-'))
    }));
    return rows.length ? [{ name: 'Bundesliga', rows }] : [];
}

// ---- Baseball: MLB Stats API ----

const MLB = 'https://statsapi.mlb.com/api/v1';

interface MlbSide {
    team?: { name?: string };
    score?: number;
    isWinner?: boolean;
}

interface MlbGame {
    gameDate?: string;
    status?: { abstractGameState?: string; detailedState?: string };
    teams?: { home?: MlbSide; away?: MlbSide };
}

async function mlbGames(): Promise<Game[]> {
    const { dates = [] } = await getJson<{ dates?: Array<{ games?: MlbGame[] }> }>(
        `${MLB}/schedule?sportId=1&startDate=${day(-14)}&endDate=${day(14)}`
    );
    return dates.flatMap(d =>
        (d.games ?? []).flatMap(game => {
            const at = new Date(game.gameDate ?? '');
            const phase = game.status?.abstractGameState;
            const state = phase === 'Final' ? 'post' : phase === 'Live' ? 'in' : 'pre';
            const side = (s: MlbSide | undefined): Side | undefined =>
                s?.team?.name
                    ? { name: s.team.name, score: String(s.score ?? ''), winner: s.isWinner === true }
                    : undefined;
            const home = side(game.teams?.home);
            const away = side(game.teams?.away);
            if (!home || !away || Number.isNaN(at.getTime())) return [];
            const played = state !== 'pre' && home.score !== '';
            return [{ league: 'MLB', at, state, status: game.status?.detailedState ?? '', played, home, away }];
        })
    );
}

interface MlbRecord {
    division?: { name?: string };
    teamRecords?: Array<{ team?: { name?: string }; wins?: number; losses?: number; winningPercentage?: string }>;
}

async function mlbTable(): Promise<Table[]> {
    const { records = [] } = await getJson<{ records?: MlbRecord[] }>(
        `${MLB}/standings?leagueId=103,104&hydrate=division`
    );
    return records.map(record => ({
        name: record.division?.name ?? 'MLB',
        rows: (record.teamRecords ?? []).map(t => ({
            name: t.team?.name ?? '?',
            values: [String(t.wins ?? '-'), String(t.losses ?? '-'), t.winningPercentage ?? '-']
        }))
    }));
}

/** One promise per source, so that one failing does not hide the others. */
export function fetchGames(leagues: League[]): Array<Promise<Game[]>> {
    const has = (sport: SportId): boolean => leagues.some(l => l.sport === sport);
    return [
        ...(has('lol') ? [lolGames(leagues.filter(l => l.sport === 'lol'))] : []),
        ...(has('dota') ? [dotaGames()] : []),
        ...(has('football') ? [ligaGames()] : []),
        ...(has('baseball') ? [mlbGames()] : [])
    ];
}

export function fetchStandings(league: League): Promise<Table[]> {
    if (league.sport === 'lol') return lolTable(league);
    if (league.sport === 'football') return ligaTable();
    return mlbTable();
}
