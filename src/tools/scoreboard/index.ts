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
import { fillLogos } from './more';
import './scoreboard.css';
import template from './scoreboardView.html?raw';
import { WATCH } from './watch';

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
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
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
    const box = el('span', 'sbd-logo');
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
    const line = el('div', `sbd-side${outcome ? ` is-${outcome}` : ''}`);
    line.append(badge(side.name, side.logo), el('span', 'sbd-name', side.name));
    if (game.played) line.append(el('strong', 'sbd-score', side.score));
    if (outcome) line.append(el('span', `sbd-mark is-${outcome}`, outcome));
    return line;
}

function gameCard(game: Game): HTMLElement {
    const card = el('li', `sbd-game${game.state === 'in' ? ' is-live' : ''}`);
    const top = el('div', 'sbd-meta');
    if (!game.undated) top.append(el('span', undefined, (game.dayOnly ? day : when).format(game.at)));
    if (game.state === 'in') top.append(el('span', 'sbd-live', '● Live'));
    if (game.state === 'pre' && !game.undated) {
        // A time that has passed must not count down
        const passed = game.at.getTime() <= Date.now();
        const soon = !passed ? until(game.at) : game.at.toDateString() === new Date().toDateString() ? 'Today' : 'Awaiting result';
        top.append(el('span', 'sbd-soon', soon));
    }
    if (game.state === 'post') top.append(el('span', 'sbd-over', '✓ Finished'));
    card.append(top);
    if (game.title) card.append(el('strong', 'sbd-name', game.title));
    else card.append(sideLine(game, game.home), sideLine(game, game.away));
    card.append(...(game.lines ?? []).map(line => el('div', 'sbd-line', line)));
    const foot = el('div', 'sbd-foot');
    const info = el('span', 'sbd-info', game.info.join(' · '));
    info.title = info.textContent;
    foot.append(info);
    // Folded details share the last line, so that every card is the same height until they are opened
    if (game.details) {
        const details = el('details', 'sbd-info');
        details.append(
            el('summary', undefined, game.details.label),
            ...game.details.lines.map(line => el('div', undefined, line))
        );
        foot.append(details);
    }
    if (game.link) {
        const label = game.state === 'in' ? '▶ Watch live' : game.link.label;
        foot.append(external({ ...game.link, label }, 'sbd-link'));
    }
    card.append(foot);
    return card;
}

/** Fades the bottom edge while there is more to scroll to. */
function fade(box: HTMLElement): void {
    box.classList.toggle('is-more', box.scrollHeight - box.scrollTop - box.clientHeight > 4);
}

/** A box that scrolls on its own, reachable by keyboard. */
function scroller<T extends HTMLElement>(box: T, label: string): T {
    box.classList.add('sbd-scroll');
    box.tabIndex = 0;
    box.setAttribute('aria-label', label);
    box.addEventListener('scroll', () => {
        fade(box);
    });
    return box;
}

/** A list of matches that scrolls inside its own box. */
function gameWindow(heading: string, games: Game[], empty: string): HTMLElement {
    const box = el('section', 'sbd-window');
    const list = scroller(el('ul', 'sbd-games'), heading);
    list.append(...(games.length ? games.slice(0, MOST).map(gameCard) : [el('li', 'sbd-note', empty)]));
    box.append(el('h2', 'sbd-heading', heading), list);
    return box;
}

function standings(league: League, table: Table, picked: string, pick: (name: string) => void): HTMLElement {
    const column = (label: string | undefined): string => `sbd-col-${label?.split(' ')[0] ?? ''}`;
    const box = el('section', `sbd-standings${table.minor ? ' is-minor' : ''}`);
    const grid = el('table', 'sbd-table');
    const head = el('tr');
    head.append(el('th', undefined, '#'), el('th', 'sbd-team', 'Team'));
    // The money column only where the source knows any of it
    const paid = table.rows.some(entry => entry.prize);
    if (paid) head.append(el('th', undefined, 'Prize'));
    head.append(...league.columns.map(label => el('th', column(label), label)));
    const formed = table.rows.some(entry => entry.form.length);
    if (formed) head.append(el('th', 'sbd-form', 'Form'));
    grid.append(head);
    table.rows.forEach((entry, i) => {
        const row = el('tr', entry.name === picked ? 'is-picked' : undefined);
        const button = el('button');
        button.type = 'button';
        button.setAttribute('aria-pressed', String(entry.name === picked));
        button.append(badge(entry.name, entry.logo), el('span', 'sbd-name', entry.name));
        // The button's clicks arrive here too, so the whole row works and the keyboard still does
        row.addEventListener('click', () => {
            pick(entry.name);
        });
        const name = el('td', 'sbd-team');
        name.append(button);
        const form = el('td', 'sbd-form');
        form.append(...entry.form.map(result => el('span', `sbd-mark is-${result}`, result)));
        row.append(
            el('td', undefined, entry.place || String(i + 1)),
            name,
            ...(paid ? [el('td', 'sbd-prize', entry.prize)] : []),
            ...entry.values.map((value, n) => el('td', column(league.columns[n]), value)),
            ...(formed ? [form] : [])
        );
        grid.append(row);
    });
    const rows = scroller(el('div', 'sbd-rows'), table.name);
    rows.append(grid);
    const [state, ...money] = table.facts ?? [];
    const heading = el('h2', 'sbd-heading', table.name);
    if (state) heading.append(el('span', 'sbd-state', state));
    box.append(heading);
    if (money.length) box.append(el('p', 'sbd-facts', money.join(' · ')));
    if (table.podium) {
        const medallists = el('ol', 'sbd-podium');
        medallists.append(
            ...table.rows.slice(0, 3).map((entry, i) => {
                const place = el('li');
                const counts = entry.values.map((value, n) => `${league.columns[n] ?? ''} ${value}`);
                place.append(
                    el('span', 'sbd-medal', ['🥇', '🥈', '🥉'][i]),
                    badge(entry.name, entry.logo),
                    el('strong', 'sbd-name', entry.name),
                    el('span', 'sbd-info', league.columns[0] === 'Gold' ? counts.join(' · ') : '')
                );
                return place;
            })
        );
        box.append(medallists);
    }
    box.append(rows);
    return box;
}

export function initScoreboard(view: HTMLElement): void {
    view.innerHTML = template;
    const saved = loadSaved();
    const out = req('#sbd-out', view);
    const status = req('#sbd-status', view);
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

        view.querySelectorAll<HTMLButtonElement>('#sbd-section button').forEach(b => {
            b.classList.toggle('active', b.dataset['section'] === saved.section);
        });
        req('#sbd-sports', view).replaceChildren(
            ...sports.map(s => option(s.name, s === sport, { sport: s.id, league: '' }))
        );
        const leagues = req('#sbd-leagues', view);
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

        // Tables without their own facts get the date from the matches
        const last = games.filter(g => g.state === 'post').sort((a, b) => +b.at - +a.at)[0];
        const ongoing = games.some(g => g.state !== 'post');
        const fallback = last
            ? [ongoing ? `● Ongoing, last result ${day.format(last.at)}` : `✓ Finished ${day.format(last.at)}`]
            : [];

        const about = el('p', 'sbd-about', league.about);
        const bar = el('div', 'sbd-bar');
        const places = WATCH[league.id] ?? [league.watch];
        bar.append(el('span', 'sbd-note', '▶ Watch:'), ...places.map(place => external(place, 'sbd-link')));
        if (team) {
            const clear = el('button', 'preset-chip-btn active', `${team} ✕`);
            clear.type = 'button';
            clear.addEventListener('click', () => {
                pick(team);
            });
            bar.append(clear);
        } else if (tables.length && games.some(g => !g.title)) {
            bar.append(el('span', 'sbd-note', 'Click a team to see only its matches.'));
        }

        const [boards, stages] = [false, true].map(minor => {
            const box = el('div', 'sbd-boards');
            box.append(...tables.filter(t => !!t.minor === minor).map(t => standings(league, { facts: fallback, ...t }, team, pick)));
            return box;
        }) as [HTMLElement, HTMLElement];
        const windows = el('div', 'sbd-windows');
        // Some sources only know what has been played, and some only have a table
        const historic = league.sport === 'dota' || league.sport === 'cs';
        if (games.length && (!historic || coming.length)) {
            windows.append(gameWindow('Live and coming up', coming, 'No matches are scheduled yet.'));
        }
        if (games.length) windows.append(gameWindow(league.id === 'athletics' ? 'Event winners' : league.sport === 'cs' ? 'Finals' : 'Latest results', done, 'No results for this period.'));
        // Picking a team redraws, which must not throw the tables back to their top
        const scrolled = new Map(
            [...out.querySelectorAll('.sbd-rows')].map(box => [box.getAttribute('aria-label'), box.scrollTop])
        );
        out.replaceChildren(about, bar, boards, stages, windows);
        // Only a box that is on the page knows its height and whether it overflows
        out.querySelectorAll<HTMLElement>('.sbd-scroll').forEach(box => {
            if (box.matches('.sbd-rows')) box.scrollTop = scrolled.get(box.getAttribute('aria-label')) ?? 0;
            fade(box);
        });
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

        // Pictures arrive afterwards, so that they never hold up the matches
        if (league.sport === 'lol' || league.sport === 'dota') return;
        const items = [...games.flatMap(g => [g.home, g.away]), ...tables.flatMap(t => t.rows)];
        const found = await fillLogos(items).catch(() => false);
        if (found && mine === turn) draw(league);
    }

    view.querySelectorAll<HTMLButtonElement>('#sbd-section button').forEach(b => {
        b.addEventListener('click', () => {
            choose({ section: SECTIONS.find(s => s === b.dataset['section']) ?? 'esports', sport: '', league: '' });
        });
    });
    req('#sbd-refresh', view).addEventListener('click', () => {
        forget();
        void load();
    });
    void load();
}
