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
import { SCORES_LATE_MS, SCORES_MS, setUpdating, whenUpdated } from './http';
import './sportsEsports.css';
import template from './sportsEsportsView.html?raw';
import { WATCH } from './watch';

const SECTIONS = ['sports', 'esports'] as const;
/** The front page of a sport. */
const FRONT = /-latest$|^cs-ranking$|^dota-pro$/;
/** Football's leagues come from two lists: home first, the big leagues, then the cups. */
const FOOTBALL = ['allsvenskan', 'pl', 'laliga', 'seriea', 'bl1', 'bl2', 'dfb', 'ucl', 'uel', 'wm'];
/** Between background requests, so that the free services' limits are left for the visitor. */
const PRELOAD_GAP_MS = 15_000;

interface Saved {
    section: (typeof SECTIONS)[number];
    sport: string;
    league: string;
}

const STORAGE_KEY = 'everything:sports-esports:v1';
/** A list longer than this is cut; it scrolls long before. */
const MOST = 80;

function loadSaved(): Saved {
    const raw = readRecord(STORAGE_KEY);
    return {
        section: SECTIONS.find(s => s === raw['section']) ?? 'sports',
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

/** Front pages first, then the order the leagues are written in: by season, not by name. */
const leaguesOf = (sport: string | undefined): League[] => {
    const rank = (l: League): number => (FRONT.test(l.id) ? -2 : FOOTBALL.indexOf(l.id));
    return LEAGUES.filter(l => l.sport === sport).sort((x, y) => rank(x) - rank(y));
};

/** The same team always gets the same colour. */
const hue = (name: string): number => Array.from(name).reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 360, 0);

/** The team's logo on its colour, or its initials when there is no logo. */
function badge(name: string, logo: string | undefined): HTMLElement {
    const box = el('span', 'spe-logo');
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
    const line = el('div', `spe-side${outcome ? ` is-${outcome}` : ''}`);
    line.append(badge(side.name, side.logo), el('span', 'spe-name', side.name));
    if (game.played) line.append(el('strong', 'spe-score', side.score));
    if (outcome) line.append(el('span', `spe-mark is-${outcome}`, outcome));
    return line;
}

function gameCard(game: Game): HTMLElement {
    const card = el('li', `spe-game${game.state === 'in' ? ' is-live' : ''}`);
    const top = el('div', 'spe-meta');
    if (!game.undated) top.append(el('span', undefined, (game.dayOnly ? day : when).format(game.at)));
    if (game.state === 'in') top.append(el('span', 'spe-live', '● Live'));
    if (game.state === 'pre' && !game.undated) {
        // A time that has passed must not count down
        const passed = game.at.getTime() <= Date.now();
        const soon = !passed
            ? until(game.at)
            : game.at.toDateString() === new Date().toDateString()
              ? 'Today'
              : 'Awaiting result';
        top.append(el('span', 'spe-soon', soon));
    }
    if (game.state === 'post') top.append(el('span', 'spe-over', '✓ Finished'));
    card.append(top);
    if (game.title) card.append(el('strong', 'spe-name', game.title));
    else card.append(sideLine(game, game.home), sideLine(game, game.away));
    card.append(...(game.lines ?? []).map(line => el('div', 'spe-line', line)));
    const foot = el('div', 'spe-foot');
    const info = el('span', 'spe-info', game.info.join(' · '));
    info.title = info.textContent;
    foot.append(info);
    // Folded details share the last line, so that every card is the same height until they are opened
    if (game.details) {
        const details = el('details', 'spe-info');
        details.append(
            el('summary', undefined, game.details.label),
            ...game.details.lines.map(line => el('div', undefined, line))
        );
        foot.append(details);
    }
    if (game.link) {
        const label = game.state === 'in' ? '▶ Watch live' : game.link.label;
        foot.append(external({ ...game.link, label }, 'spe-link'));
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
    box.classList.add('spe-scroll');
    box.tabIndex = 0;
    box.setAttribute('aria-label', label);
    box.addEventListener('scroll', () => {
        fade(box);
    });
    return box;
}

/** A list of matches that scrolls inside its own box. */
function gameWindow(heading: string, games: Game[], empty: string): HTMLElement {
    const box = el('section', 'spe-window');
    const list = scroller(el('ul', 'spe-games'), heading);
    list.append(...(games.length ? games.slice(0, MOST).map(gameCard) : [el('li', 'spe-note', empty)]));
    box.append(el('h2', 'spe-heading', heading), list);
    return box;
}

function standings(league: League, table: Table, picked: string, pick: (name: string) => void): HTMLElement {
    const column = (label: string | undefined): string => `spe-col-${label?.split(' ')[0] ?? ''}`;
    const box = el('section', `spe-standings${table.minor ? ' is-minor' : ''}`);
    const grid = el('table', 'spe-table');
    const head = el('tr');
    head.append(el('th', undefined, '#'), el('th', 'spe-team', 'Team'));
    // The money column only where the source knows any of it
    const paid = table.rows.some(entry => entry.prize);
    if (paid) head.append(el('th', undefined, 'Prize'));
    head.append(...league.columns.map(label => el('th', column(label), label)));
    const formed = table.rows.some(entry => entry.form.length);
    if (formed) head.append(el('th', 'spe-form', 'Form'));
    grid.append(head);
    table.rows.forEach((entry, i) => {
        const row = el('tr', entry.name === picked ? 'is-picked' : undefined);
        const button = el('button');
        button.type = 'button';
        button.setAttribute('aria-pressed', String(entry.name === picked));
        button.append(badge(entry.name, entry.logo), el('span', 'spe-name', entry.name));
        // The button's clicks arrive here too, so the whole row works and the keyboard still does
        row.addEventListener('click', () => {
            pick(entry.name);
        });
        const name = el('td', 'spe-team');
        name.append(button);
        const form = el('td', 'spe-form');
        form.append(...entry.form.map(result => el('span', `spe-mark is-${result}`, result)));
        row.append(
            el('td', undefined, entry.place || String(i + 1)),
            name,
            ...(paid ? [el('td', 'spe-prize', entry.prize)] : []),
            ...entry.values.map((value, n) => el('td', column(league.columns[n]), value)),
            ...(formed ? [form] : [])
        );
        grid.append(row);
    });
    const rows = scroller(el('div', 'spe-rows'), table.name);
    rows.append(grid);
    const [state, ...money] = table.facts ?? [];
    const heading = el('h2', 'spe-heading', table.name);
    if (state) heading.append(el('span', 'spe-state', state));
    box.append(heading);
    if (money.length) box.append(el('p', 'spe-facts', money.join(' · ')));
    if (table.podium) {
        const medallists = el('ol', 'spe-podium');
        medallists.append(
            ...table.rows.slice(0, 3).map((entry, i) => {
                const place = el('li');
                const counts = entry.values.map((value, n) => `${league.columns[n] ?? ''} ${value}`);
                place.append(
                    el('span', 'spe-medal', ['🥇', '🥈', '🥉'][i]),
                    badge(entry.name, entry.logo),
                    el('strong', 'spe-name', entry.name),
                    el('span', 'spe-info', league.columns[0] === 'Gold' ? counts.join(' · ') : '')
                );
                return place;
            })
        );
        box.append(medallists);
    }
    box.append(rows);
    return box;
}

export function initSportsEsports(view: HTMLElement): void {
    view.innerHTML = template;
    const saved = loadSaved();
    const out = req('#spe-out', view);
    const status = req('#spe-status', view);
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
        const inSport = leaguesOf(sport?.id);
        const league = inSport.find(l => l.id === saved.league) ?? inSport.at(0);
        if (!league) throw new Error('A sport without leagues');

        view.querySelectorAll<HTMLButtonElement>('#spe-section button').forEach(b => {
            b.classList.toggle('active', b.dataset['section'] === saved.section);
        });
        req('#spe-sports', view).replaceChildren(
            ...sports.map(s => option(s.name, s === sport, { sport: s.id, league: '' }))
        );
        const leagues = req('#spe-leagues', view);
        leagues.hidden = inSport.length < 2;
        leagues.replaceChildren(...inSport.map(l => option(l.name, l === league, { league: l.id })));
        return league;
    }

    /** `stay` keeps the match lists where they were scrolled to, for a redraw nobody asked for. */
    function draw(league: League, stay = false): void {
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

        const about = el('p', 'spe-about', league.about);
        const bar = el('div', 'spe-bar');
        const places = WATCH[league.id] ?? [league.watch];
        bar.append(el('span', 'spe-note', '▶ Watch:'), ...places.map(place => external(place, 'spe-link')));
        if (team) {
            const clear = el('button', 'preset-chip-btn active', `${team} ✕`);
            clear.type = 'button';
            clear.addEventListener('click', () => {
                pick(team);
            });
            bar.append(clear);
        } else if (tables.length && games.some(g => !g.title)) {
            bar.append(el('span', 'spe-note', 'Click a team to see only its matches.'));
        }

        const board = (minor: boolean): HTMLElement => {
            const box = el('div', 'spe-boards');
            box.append(
                ...tables
                    .filter(t => !!t.minor === minor)
                    .map(t => standings(league, { facts: fallback, ...t }, team, pick))
            );
            return box;
        };
        const boards = board(false);
        const stages = board(true);
        const windows = el('div', 'spe-windows');
        // Some sources only know what has been played, and some only have a table
        const historic = league.sport === 'dota' || league.sport === 'cs';
        if (games.length && (!historic || coming.length)) {
            windows.append(gameWindow('Live and coming up', coming, 'No matches are scheduled yet.'));
        }
        if (games.length)
            windows.append(
                gameWindow(
                    league.id === 'athletics' ? 'Event winners' : league.sport === 'cs' ? 'Finals' : 'Latest results',
                    done,
                    'No results for this period.'
                )
            );
        // Picking a team redraws, which must not throw the tables back to their top
        const scrolled = new Map(
            [...out.querySelectorAll(stay ? '.spe-scroll' : '.spe-rows')].map(box => [
                box.getAttribute('aria-label'),
                box.scrollTop
            ])
        );
        out.replaceChildren(about, bar, boards, stages, windows);
        // Only a box that is on the page knows its height and whether it overflows
        out.querySelectorAll<HTMLElement>('.spe-scroll').forEach(box => {
            // Leagues share headings, so an unfolded box is remembered per league
            box.dataset['rmKey'] = `${league.id} ${box.getAttribute('aria-label') ?? ''}`;
            box.scrollTop = scrolled.get(box.getAttribute('aria-label')) ?? 0;
            fade(box);
        });
    }

    let loadedAt = 0;
    /** Sections already fetched ahead during this visit. */
    const preloaded = new Set<string>();

    /** Fetches the section's other leagues one at a time, so that opening them is instant. */
    async function preload(section: Saved['section']): Promise<void> {
        const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
        if (preloaded.has(section) || connection?.saveData) return;
        preloaded.add(section);
        for (const league of SPORTS.filter(s => s.section === section).flatMap(s => leaguesOf(s.id))) {
            // Nobody is looking: stop, and take it up again on the next visit to the section
            if (document.hidden || !view.offsetParent) {
                preloaded.delete(section);
                return;
            }
            const began = Date.now();
            setUpdating(false);
            await Promise.allSettled([fetchGames(league), fetchStandings(league)]);
            setUpdating(true);
            // Saved answers come at once and cost the services nothing
            if (Date.now() - began > 200) await new Promise(resolve => setTimeout(resolve, PRELOAD_GAP_MS));
        }
    }

    /** `quiet` refreshes what is on screen without blanking it. */
    async function load(quiet = false): Promise<void> {
        const mine = ++turn;
        loadedAt = Date.now();
        setUpdating(true);
        const league = renderMenus();
        if (!quiet) {
            team = '';
            games = [];
            tables = [];
            status.hidden = false;
            status.textContent = 'Loading…';
            out.replaceChildren();
        }

        // Whichever of the two arrives first is shown without waiting for the other
        const show = (): void => {
            if (mine === turn) draw(league, true);
        };
        const [matches, table] = await Promise.allSettled([
            fetchGames(league).then(found => {
                if (mine !== turn) return;
                games = found;
                show();
            }),
            fetchStandings(league).then(found => {
                if (mine !== turn || !found.length) return;
                tables = found;
                show();
            })
        ]);
        if (mine !== turn) return;
        loadedAt = Date.now();

        status.hidden = matches.status === 'fulfilled' && table.status === 'fulfilled';
        status.textContent = 'The source did not answer. Try Refresh in a minute.';
        show();
        void preload(saved.section);

        // Pictures arrive afterwards, so that they never hold up the matches
        if (league.sport === 'lol' || league.sport === 'dota') return;
        const items = [...games.flatMap(g => [g.home, g.away]), ...tables.flatMap(t => t.rows)];
        const found = await fillLogos(items).catch(() => false);
        if (found) show();
    }

    const isOnScreen = (): boolean => !document.hidden && view.offsetParent !== null;
    /** A match being played is followed while the tool stays open; other pages are looked over less often. */
    const follow = (): void => {
        const live = games.some(g => g.state === 'in' || (g.state === 'pre' && g.at.getTime() <= Date.now()));
        if (isOnScreen() && Date.now() - loadedAt > (live ? SCORES_MS : SCORES_LATE_MS)) void load(true);
    };
    setInterval(follow, 60_000);
    document.addEventListener('visibilitychange', follow);
    whenUpdated(() => {
        if (isOnScreen()) void load(true);
        // Redrawn as soon as someone looks again
        else loadedAt = 0;
    });

    view.querySelectorAll<HTMLButtonElement>('#spe-section button').forEach(b => {
        b.addEventListener('click', () => {
            choose({ section: SECTIONS.find(s => s === b.dataset['section']) ?? 'sports', sport: '', league: '' });
        });
    });
    req('#spe-refresh', view).addEventListener('click', () => {
        forget();
        void load();
    });
    void load();
}
