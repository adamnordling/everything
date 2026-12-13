import { el, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import {
    LEAGUES,
    SPORTS,
    fetchGames,
    fetchStandings,
    forget,
    type Game,
    type League,
    type Link,
    type Side,
    type Table
} from './data';
import './scoreboard.css';
import template from './scoreboardView.html?raw';

const SECTIONS = ['esports', 'sports'] as const;

interface Saved {
    section: (typeof SECTIONS)[number];
    sport: string;
    league: string;
}

const STORAGE_KEY = 'everything:scoreboard:v1';
/** A list longer than this is cut; it scrolls long before. */
const MOST = 80;

function loadSaved(): Saved {
    const raw = readRecord(STORAGE_KEY);
    return {
        section: SECTIONS.find(s => s === raw['section']) ?? 'esports',
        sport: SPORTS.find(s => s.id === raw['sport'])?.id ?? '',
        league: LEAGUES.find(l => l.id === raw['league'])?.id ?? ''
    };
}

const when = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
});
const relative = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

/** "in 3 hours", "tomorrow". */
function until(at: Date): string {
    const hours = (at.getTime() - Date.now()) / 3_600_000;
    if (hours < 1) return relative.format(Math.max(1, Math.round(hours * 60)), 'minute');
    if (hours < 24) return relative.format(Math.round(hours), 'hour');
    return relative.format(Math.round(hours / 24), 'day');
}

/** The same team always gets the same colour. */
const hue = (name: string): number => [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 360, 0);

/** The team's logo on its colour, or its initials when there is no logo. */
function badge(name: string, logo: string | undefined): HTMLElement {
    const box = el('span', 'sb-logo');
    box.style.setProperty('--team', String(hue(name)));
    box.setAttribute('aria-hidden', 'true');
    box.textContent = name
        .split(/\s+/)
        .map(word => word[0] ?? '')
        .join('')
        .slice(0, 3)
        .toUpperCase();
    if (logo?.startsWith('https://')) {
        const img = el('img');
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('load', () => {
            box.replaceChildren(img);
            box.classList.add('has-logo');
        });
        img.addEventListener('error', () => {
            img.remove();
        });
        img.src = logo;
        box.append(img);
    }
    return box;
}

function external({ label, url }: Link, className: string): HTMLAnchorElement {
    const a = el('a', className, `${label} ↗`);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
}

function sideLine(game: Game, side: Side): HTMLElement {
    const other = side === game.home ? game.away : game.home;
    const outcome = game.state !== 'post' || !game.played ? '' : side.winner ? 'W' : other.winner ? 'L' : 'D';
    const line = el('div', `sb-side${outcome ? ` is-${outcome}` : ''}`);
    line.append(badge(side.name, side.logo), el('span', 'sb-name', side.name));
    if (game.played) line.append(el('strong', 'sb-score', side.score));
    if (outcome) line.append(el('span', `sb-mark is-${outcome}`, outcome));
    return line;
}

function gameCard(game: Game): HTMLElement {
    const card = el('li', `sb-game${game.state === 'in' ? ' is-live' : ''}`);
    const top = el('div', 'sb-meta');
    top.append(el('span', undefined, when.format(game.at)));
    if (game.state === 'in') top.append(el('span', 'sb-live', '● Live'));
    if (game.state === 'pre') top.append(el('span', 'sb-soon', until(game.at)));
    card.append(top, sideLine(game, game.home), sideLine(game, game.away));
    if (game.info.length) card.append(el('div', 'sb-info', game.info.join(' · ')));
    if (game.goals?.length) {
        const goals = el('details', 'sb-info');
        goals.append(
            el('summary', undefined, `Goals (${game.goals.length})`),
            ...game.goals.map(goal => el('div', undefined, goal))
        );
        card.append(goals);
    }
    if (game.link) card.append(external(game.link, 'sb-link'));
    return card;
}

/** A list of matches that scrolls inside its own box. */
function gameWindow(heading: string, games: Game[], empty: string): HTMLElement {
    const box = el('section', 'sb-window');
    const list = el('ul', 'sb-games');
    list.tabIndex = 0;
    list.setAttribute('aria-label', heading);
    list.append(...games.slice(0, MOST).map(gameCard));
    box.append(el('h2', 'sb-heading', heading), games.length ? list : el('p', 'sb-note', empty));
    return box;
}

function standings(league: League, table: Table, picked: string, pick: (name: string) => void): HTMLElement {
    const column = (label: string | undefined): string => `sb-col-${label?.charAt(0) ?? ''}`;
    const box = el('section', 'sb-standings');
    const grid = el('table', 'sb-table');
    const head = el('tr');
    head.append(el('th', undefined, '#'), el('th', 'sb-team', 'Team'));
    head.append(...league.columns.map(label => el('th', undefined, label)), el('th', 'sb-form', 'Form'));
    grid.append(head);
    table.rows.forEach((entry, i) => {
        const row = el('tr', entry.name === picked ? 'is-picked' : undefined);
        const button = el('button');
        button.type = 'button';
        button.setAttribute('aria-pressed', String(entry.name === picked));
        button.append(badge(entry.name, entry.logo), el('span', 'sb-name', entry.name));
        button.addEventListener('click', () => {
            pick(entry.name);
        });
        const name = el('td', 'sb-team');
        name.append(button);
        const form = el('td', 'sb-form');
        form.append(...entry.form.map(result => el('span', `sb-mark is-${result}`, result)));
        row.append(
            el('td', undefined, String(i + 1)),
            name,
            ...entry.values.map((value, n) => el('td', column(league.columns[n]), value)),
            form
        );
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
    /** Counts loads, so a slow answer for an earlier choice is dropped. */
    let turn = 0;
    /** The team whose matches alone are shown; empty for everyone. */
    let team = '';
    let games: Game[] = [];
    let tables: Table[] = [];

    const choose = (change: Partial<Saved>): void => {
        Object.assign(saved, change);
        writeJson(STORAGE_KEY, saved);
        void load();
    };

    const option = (label: string, active: boolean, change: Partial<Saved>): HTMLElement => {
        const button = el('button', `preset-chip-btn${active ? ' active' : ''}`, label);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(active));
        button.addEventListener('click', () => {
            choose(change);
        });
        return button;
    };

    /** Fills the menus and answers which league is open: the saved one, else the first. */
    function renderMenus(): League {
        const sports = SPORTS.filter(s => s.section === saved.section);
        const sport = sports.find(s => s.id === saved.sport) ?? sports[0];
        const inSport = LEAGUES.filter(l => l.sport === sport?.id);
        const league = inSport.find(l => l.id === saved.league) ?? (inSport[0] as League);

        view.querySelectorAll<HTMLButtonElement>('#sb-section button').forEach(b => {
            b.classList.toggle('active', b.dataset['section'] === saved.section);
        });
        req('#sb-sports', view).replaceChildren(
            ...sports.map(s => option(s.name, s === sport, { sport: s.id, league: '' }))
        );
        const leagues = req('#sb-leagues', view);
        leagues.hidden = inSport.length < 2;
        leagues.replaceChildren(...inSport.map(l => option(l.name, l === league, { league: l.id })));
        return league;
    }

    function draw(league: League): void {
        const shown = games.filter(g => !team || g.home.name === team || g.away.name === team);
        const coming = shown.filter(g => g.state !== 'post').sort((a, b) => +a.at - +b.at);
        const done = shown.filter(g => g.state === 'post').sort((a, b) => +b.at - +a.at);
        const pick = (name: string): void => {
            team = team === name ? '' : name;
            draw(league);
        };

        const bar = el('div', 'sb-bar');
        bar.append(external(league.watch, 'sb-link'));
        if (team) {
            const clear = el('button', 'preset-chip-btn active', `${team} ✕`);
            clear.type = 'button';
            clear.addEventListener('click', () => {
                pick(team);
            });
            bar.append(clear);
        } else if (tables.length) {
            bar.append(el('span', 'sb-note', 'Click a team to see only its matches.'));
        }

        const boards = el('div', 'sb-boards');
        boards.append(...tables.map(t => standings(league, t, team, pick)));
        const windows = el('div', 'sb-windows');
        // Dota's source only knows what has been played
        if (league.sport !== 'dota') {
            windows.append(gameWindow('Live and coming up', coming, 'No matches are scheduled yet.'));
        }
        windows.append(gameWindow('Latest results', done, 'No results for this period.'));
        out.replaceChildren(bar, boards, windows);
    }

    async function load(): Promise<void> {
        const mine = ++turn;
        const league = renderMenus();
        team = '';
        status.hidden = false;
        status.textContent = 'Loading…';
        out.replaceChildren();

        const [matches, table] = await Promise.allSettled([fetchGames(league), fetchStandings(league)]);
        if (mine !== turn) return;

        games = matches.status === 'fulfilled' ? matches.value : [];
        tables = table.status === 'fulfilled' ? table.value : [];
        status.hidden = matches.status === 'fulfilled' && table.status === 'fulfilled';
        status.textContent = 'The source did not answer. Try Refresh in a minute.';
        draw(league);
    }

    view.querySelectorAll<HTMLButtonElement>('#sb-section button').forEach(b => {
        b.addEventListener('click', () => {
            choose({ section: SECTIONS.find(s => s === b.dataset['section']) ?? 'esports', sport: '', league: '' });
        });
    });
    req('#sb-refresh', view).addEventListener('click', () => {
        forget();
        void load();
    });
    void load();
}
