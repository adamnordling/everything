import { el, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { LEAGUES, SPORTS, VIEWS, fetchGames, fetchStandings, forget, type Game, type League, type Table } from './data';
import './scoreboard.css';
import template from './scoreboardView.html?raw';

const SECTIONS = ['esports', 'sports'] as const;

interface Saved {
    section: (typeof SECTIONS)[number];
    sport: (typeof SPORTS)[number]['id'] | 'all';
    /** Empty for every league of the sport. */
    league: string;
    view: (typeof VIEWS)[number];
}

const STORAGE_KEY = 'everything:scoreboard:v1';

function loadSaved(): Saved {
    const raw = readRecord(STORAGE_KEY);
    return {
        section: SECTIONS.find(s => s === raw['section']) ?? 'esports',
        sport: SPORTS.find(s => s.id === raw['sport'])?.id ?? 'all',
        league: LEAGUES.find(l => l.id === raw['league'])?.id ?? '',
        view: VIEWS.find(v => v === raw['view']) ?? 'overview'
    };
}

const title = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const when = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
});

function gameRow(game: Game, withLeague: boolean): HTMLElement {
    const row = el('li', `sb-game${game.state === 'in' ? ' is-live' : ''}`);
    const meta = el('div', 'sb-meta');
    meta.append(el('span', undefined, [game.status, when.format(game.at)].filter(Boolean).join(' · ')));
    if (withLeague) meta.append(el('span', undefined, game.league));
    row.append(meta);
    for (const side of [game.home, game.away]) {
        const line = el('div', `sb-side${side.winner ? ' is-winner' : ''}`);
        line.append(el('span', undefined, side.name));
        if (game.played) line.append(el('strong', undefined, side.score));
        row.append(line);
    }
    return row;
}

function section(heading: string, games: Game[], withLeague: boolean): HTMLElement[] {
    if (!games.length) return [];
    const list = el('ul', 'sb-games');
    list.append(...games.map(game => gameRow(game, withLeague)));
    const box = el('section');
    box.append(el('h2', 'sb-heading', heading), list);
    return [box];
}

function standings(league: League, table: Table, limit?: number): HTMLElement {
    const box = el('section');
    const grid = el('table', 'sb-table');
    const head = el('tr');
    head.append(el('th', undefined, '#'), el('th', 'sb-team', 'Team'));
    head.append(...league.columns.map(label => el('th', undefined, label)));
    grid.append(head);
    table.rows.slice(0, limit).forEach((team, i) => {
        const row = el('tr');
        const name = el('td', 'sb-team', team.name);
        row.append(el('td', undefined, String(i + 1)), name, ...team.values.map(v => el('td', undefined, v)));
        grid.append(row);
    });
    box.append(el('h2', 'sb-heading', table.name), grid);
    return box;
}

export function initScoreboard(view: HTMLElement): void {
    view.innerHTML = template;
    const saved = loadSaved();
    const out = req('#sb-out', view);
    const status = req('#sb-status', view);
    /** Counts redraws, so a slow answer for an earlier choice is dropped. */
    let turn = 0;

    const choose = (change: Partial<Saved>): void => {
        Object.assign(saved, change);
        writeJson(STORAGE_KEY, saved);
        void render();
    };

    const option = (className: string, label: string, active: boolean, change: Partial<Saved>): HTMLElement => {
        const button = el('button', `${className}${active ? ' active' : ''}`, label);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(active));
        button.addEventListener('click', () => {
            choose(change);
        });
        return button;
    };

    function renderMenus(league: League | undefined): void {
        const chips = 'preset-chip-btn';
        view.querySelectorAll<HTMLButtonElement>('#sb-section button').forEach(b => {
            b.classList.toggle('active', b.dataset['section'] === saved.section);
        });
        req('#sb-sports', view).replaceChildren(
            ...[{ id: 'all' as const, name: 'All' }, ...SPORTS.filter(s => s.section === saved.section)].map(s =>
                option(chips, s.name, saved.sport === s.id, { sport: s.id, league: '' })
            )
        );
        const inSport = LEAGUES.filter(l => l.sport === saved.sport);
        const leagues = req('#sb-leagues', view);
        leagues.hidden = inSport.length < 2;
        leagues.replaceChildren(
            option(chips, 'All leagues', !league, { league: '' }),
            ...inSport.map(l => option(chips, l.name, l === league, { league: l.id }))
        );
        const views = req('#sb-views', view);
        views.hidden = !league;
        views.replaceChildren(
            ...(league?.views ?? []).map(v => option('', title(v), saved.view === v, { view: v }))
        );
    }

    async function render(): Promise<void> {
        const mine = ++turn;
        const sports: string[] = SPORTS.filter(s => s.section === saved.section).map(s => s.id);
        // A sport kept from the other section does not apply to this one
        if (saved.sport !== 'all' && !sports.includes(saved.sport)) saved.sport = 'all';
        const inSport = LEAGUES.filter(l => (saved.sport === 'all' ? sports.includes(l.sport) : l.sport === saved.sport));
        // A sport with one league needs no choosing
        const league =
            saved.sport !== 'all' && inSport.length === 1 ? inSport[0] : inSport.find(l => l.id === saved.league);
        renderMenus(league);

        const shownView = league?.views.includes(saved.view) ? saved.view : 'overview';
        const wantsGames = shownView !== 'standings';
        const wantsTable =
            league?.views.includes('standings') && (shownView === 'overview' || shownView === 'standings');
        status.hidden = false;
        status.textContent = 'Loading…';
        out.replaceChildren();

        const [games, tables] = await Promise.all([
            Promise.allSettled(wantsGames ? fetchGames(league ? [league] : inSport) : []),
            Promise.allSettled(wantsTable && league ? [fetchStandings(league)] : [])
        ]);
        if (mine !== turn) return;

        const all = games.flatMap(r => (r.status === 'fulfilled' ? r.value : [])).sort((a, b) => +a.at - +b.at);
        const today = new Date().toDateString();
        const now = all.filter(g => g.state === 'in' || g.at.toDateString() === today);
        const later = all.filter(g => g.state === 'pre' && g.at.toDateString() !== today);
        const done = all.filter(g => g.state === 'post' && g.at.toDateString() !== today).reverse();
        const most = 50;
        const table = tables[0]?.status === 'fulfilled' ? tables[0].value : [];
        // Dota's matches come from many tournaments, so each one is named
        const mixed = !league || league.sport === 'dota';

        if (shownView === 'upcoming') {
            out.append(...section('Live and today', now, false), ...section('Coming up', later.slice(0, most), false));
        } else if (shownView === 'results') {
            const finished = now.filter(g => g.state === 'post');
            out.append(...section('Latest results', [...finished, ...done].slice(0, most), mixed));
        } else if (shownView === 'standings' && league) {
            out.append(...table.map(t => standings(league, t)));
        } else {
            out.append(
                ...section('Live and today', now, mixed),
                ...section('Coming up', later.slice(0, mixed ? 30 : 6), mixed),
                ...section('Latest results', done.slice(0, mixed ? 20 : 6), mixed),
                ...(league ? table.map(t => standings(league, t, 5)) : [])
            );
        }

        const failed = [...games, ...tables].some(r => r.status === 'rejected');
        status.textContent = failed
            ? 'Not every source answered. Try Refresh in a minute.'
            : 'Nothing to show for this period.';
        status.hidden = !failed && out.childElementCount > 0;
    }

    view.querySelectorAll<HTMLButtonElement>('#sb-section button').forEach(b => {
        b.addEventListener('click', () => {
            choose({ section: SECTIONS.find(s => s === b.dataset['section']) ?? 'esports', sport: 'all', league: '' });
        });
    });
    req('#sb-refresh', view).addEventListener('click', () => {
        forget();
        void render();
    });
    void render();
}
