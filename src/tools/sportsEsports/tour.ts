/** Tennis and golf: the season's tournaments and their winners, from Wikipedia. */
import type { Game, League, Side, Table } from './data';
import { countTitles, wikiTables } from './more';

const NOBODY: Side = { name: '', score: '', winner: false };
const year = (): number => new Date().getFullYear();

/** This year's page, or last year's while this year's is not written yet. */
async function seasonTables(page: (year: number) => string): Promise<{ season: number; tables: Tables }> {
    try {
        return { season: year(), tables: await wikiTables(page(year())) };
    } catch {
        return { season: year() - 1, tables: await wikiTables(page(year() - 1)) };
    }
}
type Tables = Awaited<ReturnType<typeof wikiTables>>;

/** "Jan 11" or "5 Jan" in the season's year. */
const dateIn = (text: string, season: number): Date | undefined => {
    const found = /(\d{1,2}) ([A-Z][a-z]{2})|([A-Z][a-z]{2})[a-z]* (\d{1,2})/.exec(text);
    if (!found) return undefined;
    const date = new Date(`${found[2] ?? found[3] ?? ''} ${found[1] ?? found[4] ?? ''}, ${season} 12:00`);
    return Number.isNaN(date.getTime()) ? undefined : date;
};

/** A final is one row: week, tournament, champion, runner-up and the rest of the draw. */
async function tennis(tour: 'ATP' | 'WTA'): Promise<Game[]> {
    const { season, tables } = await seasonTables(y => `${y}_${tour}_Tour`);
    const games: Game[] = [];
    for (const { head, rows } of tables) {
        if (head[1] !== 'Tournament' || !head[2]?.startsWith('Champion')) continue;
        let week: Date | undefined;
        for (const raw of rows) {
            // The week spans several rows; doubles rows are shorter still and are left out
            const dated = dateIn(raw[0]?.text ?? '', season);
            week = dated ?? week;
            const [, tournament, champion, second] = dated ? raw : [undefined, ...raw];
            const name = tournament?.links[0];
            const winner = champion?.links[0];
            const loser = second?.links[0];
            if (raw.length < (dated ? 6 : 5) || !week || !name) continue;
            const done = !!winner && !!loser;
            if (!done && Date.now() - week.getTime() > 14 * 86_400_000) continue;
            const side = (who: string, page: string | undefined, score: string, won: boolean): Side => ({
                name: who,
                page,
                score,
                winner: won
            });
            games.push({
                at: week,
                dayOnly: true,
                state: done ? 'post' : 'pre',
                title: done ? undefined : name,
                info: [name],
                lines: done ? [champion?.text.replace(winner, '').trim() ?? ''].filter(Boolean) : [],
                played: false,
                home: done ? side(winner, champion?.page, '', true) : NOBODY,
                away: done ? side(loser, second?.page, '', false) : NOBODY
            });
        }
    }
    return games;
}

async function golfEvents(): Promise<Game[]> {
    const { season, tables } = await seasonTables(y => `${y}_PGA_Tour`);
    return tables.flatMap(({ head, rows }) => {
        const at = ['Date', 'Tournament', 'Location', 'Purse', 'Winner'].map(label =>
            head.findIndex(text => text.startsWith(label))
        );
        if (at.includes(-1)) return [];
        return rows.flatMap((cells): Game[] => {
            const [date, name, place, purse, winner] = at.map(i => cells[i]?.text ?? '');
            const when = dateIn(date ?? '', season);
            // "Chris Gotterup (3)": the number counts earlier wins
            const who = winner?.replace(/\s*\(.*$/, '') ?? '';
            if (!when || !name || who === 'Canceled') return [];
            const done = !!who;
            if (!done && Date.now() - when.getTime() > 7 * 86_400_000) return [];
            return [
                {
                    at: when,
                    dayOnly: true,
                    state: done ? 'post' : 'pre',
                    title: name,
                    info: [place ?? ''].filter(Boolean),
                    lines: [done ? `🏆 ${who}` : '', /\d/.test(purse ?? '') ? `Purse $${purse}` : ''].filter(Boolean),
                    played: false,
                    home: NOBODY,
                    away: NOBODY
                }
            ];
        });
    });
}

async function golfMoney(): Promise<Table[]> {
    const { season, tables } = await seasonTables(y => `${y}_PGA_Tour`);
    const list = tables.find(t => t.head[0] === 'Position' && t.head[2]?.startsWith('Prize money'));
    const rows = (list?.rows ?? []).flatMap(([place, player, money]) =>
        player?.text && money?.text
            ? [{ name: player.text, page: player.page, place: place?.text, values: [`$${money.text}`], form: [] }]
            : []
    );
    return rows.length ? [{ name: `Money list ${season}`, rows, facts: [] }] : [];
}

const tennisTour = (tour: 'ATP' | 'WTA', who: string, url: string): League => ({
    id: tour.toLowerCase(),
    name: tour,
    about: `The ${who} professional tour: every tournament’s final this season and who has won the most.`,
    sport: 'tennis',
    columns: ['Titles', 'Finals'],
    watch: { label: `${tour} Tour`, url },
    games: () => tennis(tour),
    tables: async () => countTitles(await tennis(tour))
});

export const TOUR_LEAGUES: readonly League[] = [
    tennisTour('ATP', 'men’s', 'https://www.atptour.com'),
    tennisTour('WTA', 'women’s', 'https://www.wtatennis.com'),
    {
        id: 'pga',
        name: 'PGA Tour',
        about: 'The leading men’s golf tour, with the season’s tournaments, winners and the money list.',
        sport: 'golf',
        columns: ['Prize money'],
        watch: { label: 'PGA Tour', url: 'https://www.pgatour.com' },
        games: golfEvents,
        tables: golfMoney
    }
];
