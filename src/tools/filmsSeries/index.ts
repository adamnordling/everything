import { debounce, el, req, savesData, scrollBehavior } from '../../core/dom';
import { isPreloaded, preloadImages } from '../../core/preloadImages';
import { initStrip } from '../../core/scrollStrip';
import { writeJson } from '../../core/storage';
import { fetchOffers, type Offer } from './available';
import { fetchDetails, withDetails, type Details, type Season } from './details';
import {
    fetchPopular,
    fetchRecent,
    fetchSearch,
    fillRatings,
    newest,
    topRated,
    type List,
    type Title,
    type Type
} from './catalog';
import { airText, bySoonest, nextLine, readFollowing, refreshFollowing, writeFollowing } from './following';
import { addTomatoes, fetchTomatoes } from './tomatoes';
import './filmsSeries.css';
import template from './filmsSeriesView.html?raw';

const CACHES = 'everything:films-series:cache:';
/** Kept between visits and shown at once; after 12 hours a new list is fetched behind the saved one. */
const CACHE_KEY = `${CACHES}v7:`;
const FRESH_MS = 12 * 60 * 60 * 1000;
/** This many posters of a row are fetched first, the rest as they come near. About as many as a wide screen shows. */
const EAGER = 12;
/** This many of every tab's rows are fetched ahead: more than a wide screen shows, for a start on scrolling too. */
const AHEAD = 24;
/** The mouse has to rest this long on a poster before its details are fetched ahead. */
const DWELL_MS = 80;
/** The faded end of a row, which a card has to be clear of to be seen. */
const FADE_PX = 40;

type Source = 'recent' | 'popular' | 'genre' | 'search';

/** One list to show titles from. */
interface Wanted {
    source: Source;
    type: Type;
    batch: number;
    /** The genre, or what is searched for. */
    name: string;
    key: string;
}

interface Cached {
    at: number;
    titles: Title[];
}

/** A list on its way: first as the catalogue has it, then with the IMDb ratings it lacks. */
interface Loading {
    bare: Promise<Title[]>;
    rated: Promise<Title[]>;
}

const pending = new Map<string, Loading>();
/** The lists of a genre or a search last until the page is left: there is no end to them, and storage would fill up. */
const passing = new Map<string, Cached>();

function readCache(key: string): Cached | null {
    const held = passing.get(key);
    if (held) return held;
    try {
        const cached = JSON.parse(localStorage.getItem(key) ?? 'null') as Cached | null;
        return cached && Array.isArray(cached.titles) ? cached : null;
    } catch {
        // A broken or blocked cache only means fetching again
        return null;
    }
}

/** Lists saved by an earlier version of the tool, which nothing reads any more. */
function dropOldCaches(): void {
    try {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith(CACHES) && !key.startsWith(CACHE_KEY)) localStorage.removeItem(key);
        }
    } catch {
        // Storage blocked: there is nothing to drop
    }
}

function fetchList({ source, type, batch, name }: Wanted): Promise<List> {
    if (source === 'recent') return fetchRecent(type, batch);
    return source === 'search' ? fetchSearch(type, name) : fetchPopular(type, batch, name);
}

/** Popular and Top rated share theirs. */
function fetchTitles(wanted: Wanted): Loading {
    const { key, source } = wanted;
    const waiting = pending.get(key);
    if (waiting) return waiting;
    const list = fetchList(wanted);
    const loading = {
        bare: list.then(({ titles }) => titles),
        rated: list
            .then(fillRatings)
            .then(({ titles, complete }) => {
                const cached: Cached = { at: Date.now(), titles };
                if (complete && (source === 'genre' || source === 'search')) passing.set(key, cached);
                else if (complete) writeJson(key, cached);
                return titles;
            })
            .finally(() => pending.delete(key))
    };
    // Not every caller waits for both, and each reports a failure to the one that does
    for (const step of Object.values(loading)) step.catch(() => undefined);
    pending.set(key, loading);
    return loading;
}

/**
 * Connects early to the hosts of the posters, old and new, of the lists behind the catalogue's redirect, and of the
 * ratings that are asked for once a list is in.
 */
function preconnect(): void {
    for (const [host, cors] of [
        ['https://images.metahub.space', false],
        ['https://live.metahub.space', false],
        ['https://cinemeta-catalogs.strem.io', true],
        ['https://api.agregarr.org', true],
        ['https://query.wikidata.org', true]
    ] as const) {
        if (document.head.querySelector(`link[rel="preconnect"][href="${host}"]`)) continue;
        const link = el('link');
        link.rel = 'preconnect';
        link.href = host;
        if (cors) link.crossOrigin = 'anonymous';
        document.head.append(link);
    }
}

const typeOf = (block: HTMLElement): Type => (block.dataset['type'] === 'series' ? 'series' : 'movie');

/** IMDb's yellow badge and the rating. */
const imdb = (rating: number | null): Node[] => [
    el('i', 'fs-imdb', 'IMDb'),
    document.createTextNode(rating?.toFixed(1) ?? '–')
];

/** A tomato and the percentage; under 60 it is rotten, and green. */
function tomato(score: number): Node[] {
    const icon = el('i', score < 60 ? 'fs-tomato is-rotten' : 'fs-tomato', '🍅');
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', 'Rotten Tomatoes');
    return [icon, document.createTextNode(`${score}%`)];
}

function outside(name: string, href: string, className?: string): HTMLAnchorElement {
    const link = el('a', className, name);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
}

const backdropUrl = (id: string, size: 'small' | 'medium'): string =>
    `https://images.metahub.space/background/${size}/${id}/img`;

/** The small picture at once; on a sharp screen the large one, close to a megabyte, takes over when it is all in. */
function backdrop(id: string): HTMLImageElement {
    const image = el('img', 'fs-backdrop');
    image.src = backdropUrl(id, 'small');
    image.alt = '';
    image.addEventListener('error', () => {
        image.remove();
    });
    if (window.devicePixelRatio > 1.25 && !savesData()) {
        const large = new Image();
        large.src = backdropUrl(id, 'medium');
        large
            .decode()
            .then(() => {
                image.src = large.src;
            })
            .catch(() => {
                // The small one stays
            });
    }
    return image;
}

const warmed = new Set<string>();
let warming: number | undefined;

/** Fetches what the panel shows of a title that is pointed at, so that it is there when the title is opened. */
function warm(event: Event, type: Type): void {
    window.clearTimeout(warming);
    const id = (event.target as Element).closest<HTMLElement>('.fs-card')?.dataset['id'];
    if (!id || warmed.has(id) || savesData()) return;
    warming = window.setTimeout(() => {
        warmed.add(id);
        new Image().src = backdropUrl(id, 'small');
        // One that fails is asked for again when the title is opened
        void Promise.allSettled([fetchDetails(type, id), fetchOffers(type, id)]);
    }, DWELL_MS);
}

const aboutLine = (title: Title): string =>
    [title.years, title.runtime, title.genres.join(', ')].filter(Boolean).join(' · ');

/** Drawn, as the + and ✓ of a font do not sit in the middle of their line. */
const icon = (path: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`;
const PLUS = icon('M12 5v14M5 12h14');
const CHECK = icon('M5 12.5l4.5 4.5L19 7.5');

function showWatching(button: Element, name: string, isWatching: boolean): void {
    button.innerHTML = isWatching ? CHECK : PLUS;
    button.setAttribute('aria-pressed', String(isWatching));
    button.setAttribute('aria-label', `Watching ${name}`);
    button.setAttribute('title', isWatching ? 'Remove from Watching' : 'Add to Watching');
}

/** What can change on a card without its poster having to load again. */
function updateCard(box: HTMLElement, title: Title, line: string, isWatching: boolean): void {
    const rating = el('span');
    rating.append(...imdb(title.rating));
    const ratings = [rating];
    if (title.tomatoes !== null) {
        const score = el('span');
        score.append(...tomato(title.tomatoes));
        ratings.push(score);
    }
    req('.fs-rating', box).replaceChildren(...ratings);
    req('small', box).textContent = line;
    const watch = box.querySelector('.fs-watch');
    if (watch) showWatching(watch, title.name, isWatching);
}

/** Shared out over the catalogue's two hosts, as a browser only fetches six pictures at a time from each. */
const posterUrl = (id: string): string =>
    `https://${Number(id.slice(2)) % 2 ? 'live' : 'images'}.metahub.space/poster/small/${id}/img`;

/**
 * Fetches the first posters of every tab, so that they are there when a tab is opened: what each shows at once, then
 * what comes in on scrolling. Called again when ratings come in, as those change which titles are first.
 */
function preloadPosters(popular: readonly Title[], recent: readonly Title[]): void {
    const urls = (titles: readonly Title[], from: number, to: number): string[] =>
        titles.slice(from, to).map(t => posterUrl(t.id));
    const top = topRated(popular);
    preloadImages([...urls(top, 0, EAGER), ...urls(popular, 0, EAGER)], 'first', 'films-series');
    const fresh = newest([...recent, ...popular], Date.now());
    preloadImages(
        [fresh, top, popular].flatMap(titles => urls(titles, EAGER, AHEAD)),
        'rest',
        'films-series'
    );
}

function card(title: Title, index: number, type: Type): HTMLElement {
    const box = el('div', 'fs-card');
    box.dataset['id'] = title.id;
    const button = el('button', 'fs-open');
    button.type = 'button';
    button.draggable = false;

    const poster = el('span', 'fs-poster');
    const image = el('img');
    // Before the address, or the request is already on its way without it
    if (index < EAGER) image.fetchPriority = 'high';
    const url = posterUrl(title.id);
    const isReady = isPreloaded(url);
    image.loading = index < EAGER || isReady ? 'eager' : 'lazy';
    // One that is there already is drawn together with its card
    image.decoding = isReady ? 'sync' : 'async';
    image.src = url;
    // The name under it says the same
    image.alt = '';
    image.draggable = false;
    image.addEventListener('error', () => {
        image.remove();
    });
    poster.append(image, el('span', 'fs-rating'));
    button.append(poster, el('span', 'fs-name', title.name), el('small'));
    box.append(button);
    if (type === 'series') {
        const watch = el('button', 'fs-watch');
        watch.type = 'button';
        box.append(watch);
    }
    return box;
}

/** The services that have it, each a link with its icon. */
function offerList(label: string, offers: readonly Offer[]): HTMLElement {
    const row = el('p', 'fs-offers');
    row.append(el('span', undefined, label));
    for (const { name, how, url, icon } of offers) {
        const link = outside('', url, 'btn-action-pill');
        link.title = how;
        if (icon) {
            const image = el('img');
            image.src = icon;
            image.alt = '';
            image.addEventListener('error', () => {
                image.remove();
            });
            link.append(image);
        }
        link.append(name);
        row.append(link);
    }
    return row;
}

/** A season that folds out into its episodes. */
function seasonBox({ season, about, episodes }: Season, isOpen: boolean, now: number): HTMLElement {
    const box = el('details', 'fs-season');
    box.open = isOpen;
    const head = el('summary');
    const label = el('span');
    label.append(el('b', undefined, `Season ${season}`), el('small', undefined, about));
    head.append(label);
    const next = episodes.find(e => e.at !== null && e.at > now);
    const list = el('ol');
    for (const entry of episodes) {
        const { episode, name, at } = entry;
        const row = el('li');
        if (entry === next) row.className = 'is-next';
        else if (at !== null && at <= now) row.className = 'is-out';
        row.append(
            el('span', undefined, episode > 0 ? String(episode) : ''),
            el('span', undefined, name || `Episode ${episode > 0 ? episode : ''}`),
            el('span', undefined, at === null ? 'No date yet' : airText(at, now))
        );
        list.append(row);
    }
    box.append(head, list);
    return box;
}

function loadMore(): HTMLElement {
    const button = el('button', 'fs-deeper');
    button.type = 'button';
    const arrow = el('b', undefined, '→');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(arrow, el('span', undefined, 'Load more'));
    return button;
}

export function initFilmsSeries(stage: HTMLElement): void {
    preconnect();
    dropOldCaches();
    stage.innerHTML = template;

    const search = req<HTMLInputElement>('#fs-search', stage);
    const genre = req<HTMLSelectElement>('#fs-genre', stage);
    const rating = req<HTMLSelectElement>('#fs-rating', stage);
    const year = req<HTMLSelectElement>('#fs-year', stage);
    const split = req('.fs-split', stage);
    const panel = req('.fs-detail', stage);
    /** What the open panel is about, and the row it belongs to. */
    let picked: { title: Title; block: HTMLElement } | undefined;
    /** Every title that has been on screen, to find the one a card stands for. */
    const known = new Map<string, Title>();
    const tabs = [...stage.querySelectorAll<HTMLButtonElement>('#fs-tabs > button')];
    const blocks = [...stage.querySelectorAll<HTMLElement>('section[data-type]')];
    let tab = 'new';
    /** What is searched for; the rows then show that instead of the tab. */
    let query = '';
    /** How many times each row has been asked for more. */
    const depths = new Map<HTMLElement, number>();
    /** Counts the fills of each row, so that an earlier one that is still waiting does not draw over a later one. */
    const turns = new Map<HTMLElement, number>();

    async function fill(block: HTMLElement): Promise<void> {
        const type = typeOf(block);
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        const asked = query ? 'search' : tab;
        const chosen = query ? '' : genre.value;
        const sources: Source[] = [];
        if (asked === 'search') sources.push('search');
        else if (asked !== 'following') {
            // New releases are also among the popular ones, which more often have a rating already
            if (asked === 'new') sources.push('recent');
            sources.push('popular');
            // Of some genres the lists of everything hold only a few
            if (chosen) sources.push('genre');
        }
        const depth = depths.get(block) ?? 0;
        const wanted = sources.flatMap(source => {
            // A search has one list, and of a genre its own list has more to load than the popular one
            const once = source === 'search' || (source === 'popular' && chosen !== '');
            const name = source === 'search' ? query : source === 'genre' ? chosen : '';
            return Array.from({ length: once ? 1 : depth + 1 }, (_, batch): Wanted => {
                const key = `${CACHE_KEY}${source}:${type}:${batch}${name && `:${name}`}`;
                return { source, type, batch, name, key };
            });
        });
        /** The lists that are in, by key. */
        const got = new Map<string, Title[]>();
        const turn = (turns.get(block) ?? 0) + 1;
        turns.set(block, turn);
        let waiting = wanted.length;
        /** Whether the last step found anything, so that there may be more after it. */
        let goesOn = false;
        // What is already shown stays until everything is in, so that the row does not jump
        const shown = !!list.querySelector('.fs-card');

        const draw = (): void => {
            const now = Date.now();
            const byId = new Map<string, Title>();
            const arrived = wanted.flatMap(({ key }) => got.get(key) ?? []);
            for (const t of arrived) if (!byId.get(t.id)?.rating) byId.set(t.id, t);
            const titles = [...byId.values()];
            const following = readFollowing();
            const watching = new Set(following.map(f => f.id));
            const followed = asked === 'following' ? bySoonest(following, now) : [];
            const lines = new Map(followed.map(f => [f.id, nextLine(f, now)]));
            const ordered =
                asked === 'following'
                    ? followed
                    : asked === 'new'
                      ? newest(titles, now)
                      : asked === 'top'
                        ? topRated(titles)
                        : titles;
            const browsing = asked !== 'following' && asked !== 'search';
            // The top list is ordered by rating already, so there it is the age that is chosen
            const least = browsing && asked !== 'top' ? Number(rating.value) : 0;
            const since = asked === 'top' ? Number(year.value) : 0;
            const found = ordered.filter(
                t =>
                    (!chosen || t.genres.includes(chosen)) &&
                    (least < 0 || !least || (t.rating !== null && t.rating >= least)) &&
                    (!since || Number.parseInt(t.years, 10) >= since)
            );
            const all = list.classList.contains('is-grid');
            const none = waiting
                ? 'Loading…'
                : asked === 'search' && got.size
                  ? 'Nothing found.'
                  : asked === 'search'
                    ? 'Could not be fetched. Try again in a moment.'
                    : asked === 'following' && !ordered.length
                      ? 'Nothing here yet. Press + on the poster of a series you are watching.'
                      : browsing && !titles.length
                        ? 'Could not be fetched. Try another tab and come back.'
                        : 'Nothing matches these filters.';
            // A search knows only names and years, so it does not replace what another list told
            for (const t of found) {
                const old = known.get(t.id);
                known.set(t.id, {
                    ...(old?.genres.length && !t.genres.length ? old : t),
                    rating: t.rating ?? old?.rating ?? null,
                    tomatoes: t.tomatoes ?? old?.tomatoes ?? null
                });
            }
            const open = picked && known.get(picked.title.id);
            if (open) showScores(open);
            // A title that stays keeps its element, so that its poster does not blink
            const before = new Map([...list.querySelectorAll<HTMLElement>('.fs-card')].map(c => [c.dataset['id'], c]));
            list.replaceChildren(
                ...(found.length
                    ? found.map((t, i) => {
                          const element = before.get(t.id) ?? card(t, i, type);
                          // Of a series being watched it is the next episode that counts
                          updateCard(element, t, lines.get(t.id) ?? t.years, watching.has(t.id));
                          element.classList.toggle('is-picked', picked?.block === block && picked.title.id === t.id);
                          return element;
                      })
                    : [el('p', 'fs-note', none)])
            );
            // At the end of the row, so that it takes no height of its own
            if (waiting && found.length) list.append(el('p', 'fs-note', 'Loading…'));
            else if (!waiting && goesOn) list.append(loadMore());
            more.hidden = !found.length;
            more.textContent = all ? 'Show less' : `Show all (${found.length})`;
            // After the posters on screen. The other tabs only need the popular list, so nothing else is waited for
            const first = (source: Source): Title[] => got.get(`${CACHE_KEY}${source}:${type}:0`) ?? [];
            const popular = first('popular');
            if (popular.length) preloadPosters(popular, first('recent'));
        };

        if (!wanted.length) {
            draw();
            return;
        }
        if (!shown) {
            more.hidden = true;
            list.replaceChildren(el('p', 'fs-note', 'Loading…'));
        }
        let queued = false;
        /** Lists that arrive together are drawn together. */
        const drawSoon = (): void => {
            if (queued || (shown && waiting)) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                if (turns.get(block) === turn) draw();
            });
        };
        await Promise.all(
            wanted.map(async entry => {
                const { source, batch, key } = entry;
                const add = (titles: Title[]): void => {
                    if (!got.has(key)) waiting--;
                    got.set(key, addTomatoes(titles));
                    if (source !== 'search' && batch === depth && titles.length) goesOn = true;
                    drawSoon();
                };
                const cached = readCache(key);
                const addScores = async (titles: Title[]): Promise<void> => {
                    if (await fetchTomatoes(titles)) add(titles);
                };
                if (cached) add(cached.titles);
                if (cached && Date.now() - cached.at < FRESH_MS) {
                    await addScores(cached.titles);
                    return;
                }
                try {
                    const { bare, rated } = fetchTitles(entry);
                    // While someone types, the matches matter more than their ratings
                    if (!cached && (!shown || source === 'search')) add(await bare);
                    const titles = await rated;
                    // Newer titles do not rearrange a row that someone is already in
                    const stays = cached && (list.scrollLeft > 0 || picked?.block === block);
                    if (!stays) add(titles);
                    await addScores(stays ? cached.titles : titles);
                } catch {
                    if (got.has(key)) return;
                    // The other lists still show, and this one can be asked for again
                    waiting--;
                    goesOn = source !== 'search';
                    drawSoon();
                }
            })
        );
    }

    /** A full grid rearranges when the panel opens or shuts: this keeps the tapped card where it was on screen. */
    function holding(card: Element | null, change: () => void): void {
        const before = card?.getBoundingClientRect().top;
        change();
        if (before === undefined || !card || !split.querySelector('.is-grid')) return;
        const shift = card.getBoundingClientRect().top - before;
        // Even a scroll by nothing would stop the smooth one of `lift`
        if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
    }

    /** How far the page was scrolled to keep the tapped poster above the panel; shutting it scrolls back. */
    let lifted = 0;

    /** On a phone the panel covers the lower part of the screen: brings a poster behind it into view, no further. */
    function lift(card: Element): void {
        if (getComputedStyle(panel).position !== 'fixed') return;
        const { top, bottom } = card.getBoundingClientRect();
        const covered = bottom + 8 - (window.innerHeight - panel.offsetHeight);
        const room = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
        const by = Math.min(covered, top - 8, room);
        if (by <= 0) return;
        lifted += by;
        window.scrollBy({ top: by, behavior: scrollBehavior() });
    }

    function closeDetail(): void {
        if (!picked) return;
        const { block } = picked;
        if (lifted) window.scrollBy({ top: -lifted, behavior: scrollBehavior() });
        lifted = 0;
        picked = undefined;
        split.classList.remove('is-open');
        panel.inert = true;
        block.querySelector('.fs-card.is-picked')?.classList.remove('is-picked');
    }

    /** Puts a series among those being watched, or takes it off. */
    async function toggleWatching(title: Title): Promise<void> {
        const before = readFollowing();
        const others = before.filter(f => f.id !== title.id);
        const stops = others.length < before.length;
        const saved = writeFollowing(stops ? others : [...before, { ...title, status: '', upcoming: [], checked: 0 }]);
        const isListed = tab === 'following' && !query;
        // What has left the list it was opened from has nothing to stay open beside
        if (stops && saved && isListed && picked?.title.id === title.id) closeDetail();
        else mark(title, saved ? '' : 'This browser could not save it.');
        if (isListed) for (const block of blocks) if (!block.hidden) void fill(block);
        // Its next episode is then on the dashboard at once
        if (saved && !stops) await refreshFollowing();
    }

    /** Shows on its posters, and in the panel if it is open there, whether a series is being watched. */
    function mark(title: Title, status = ''): void {
        const isWatching = readFollowing().some(f => f.id === title.id);
        for (const button of stage.querySelectorAll(`[data-id="${title.id}"] .fs-watch`)) {
            showWatching(button, title.name, isWatching);
        }
        if (picked?.title.id !== title.id) return;
        const toggle = req('.fs-actions button', panel);
        toggle.textContent = isWatching ? '✓ Watching' : '+ Watching';
        toggle.title = isWatching ? 'Remove from Watching' : 'Shows its next episode on the dashboard';
        toggle.setAttribute('aria-pressed', String(isWatching));
        toggle.classList.toggle('highlight', isWatching);
        req('[role="status"]', panel).textContent = status;
    }

    function showScores(title: Title): void {
        const users = outside('', `https://www.imdb.com/title/${title.id}/`);
        users.append(...imdb(title.rating), ' ↗');
        const links = [users];
        if (title.tomatoes !== null) {
            const search = `https://www.rottentomatoes.com/search?search=${encodeURIComponent(title.name)}`;
            const critics = outside('', search);
            critics.append(...tomato(title.tomatoes), ' Rotten Tomatoes ↗');
            links.push(critics);
        }
        req('.fs-scores', panel).replaceChildren(...links);
    }

    function showFacts(into: HTMLElement, facts: Details['facts']): void {
        into.replaceChildren(
            ...facts.flatMap(([name, value]) => [el('dt', undefined, name), el('dd', undefined, value)])
        );
    }

    /** The newest season first; the one that is airing is open, or else the newest. */
    function showSeasons(into: HTMLElement, seasons: readonly Season[]): void {
        if (!seasons.length) return;
        const now = Date.now();
        const airing = seasons.find(s => s.episodes.some(e => e.at !== null && e.at > now)) ?? seasons.at(-1);
        into.replaceChildren(
            el('h4', undefined, 'Episodes'),
            ...seasons.map(s => seasonBox(s, s === airing, now)).reverse()
        );
    }

    function showOffers(into: HTMLElement, title: Title, type: Type): void {
        const more = outside(
            'More on JustWatch ↗',
            `https://www.justwatch.com/se/search?q=${encodeURIComponent(title.name)}`,
            'fs-note'
        );
        into.replaceChildren(el('p', 'fs-note', 'Looking for where to watch it…'), more);
        void fetchOffers(type, title.id)
            .then(offers => {
                const included = offers.filter(o => o.included);
                const paid = offers.filter(o => !o.included);
                into.replaceChildren(
                    ...(included.length ? [offerList('Available at:', included)] : []),
                    ...(paid.length ? [offerList('Rent or buy:', paid)] : []),
                    ...(offers.length ? [] : [el('p', 'fs-note', 'No information here. JustWatch may know:')]),
                    more
                );
            })
            .catch(() => {
                into.replaceChildren(more);
            });
    }

    function showTitle(title: Title, block: HTMLElement): void {
        // From one title to the next the page stays where it is
        const already = lifted;
        lifted = 0;
        closeDetail();
        lifted = already;
        picked = { title, block };
        const type = typeOf(block);

        const close = el('button', 'fs-close', '×');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close');
        close.addEventListener('click', () => {
            holding(picked?.block.querySelector('.fs-card.is-picked') ?? null, closeDetail);
        });

        const about = el('p', 'fs-note', aboutLine(title));
        const plot = el('p', undefined, title.plot);
        const cast = title.people.filter(p => !title.directors.includes(p));

        const status = el('p', 'fs-note');
        status.setAttribute('role', 'status');

        const actions = el('div', 'fs-actions');
        const toggle = el('button', 'btn-action-pill');
        toggle.type = 'button';
        toggle.hidden = type !== 'series';
        toggle.addEventListener('click', () => {
            void toggleWatching(picked?.title ?? title);
        });
        actions.append(toggle);

        const next = el('p', 'fs-next');
        const offers = el('div', 'fs-where');
        showOffers(offers, title, type);
        const seasons = el('div', 'fs-seasons');

        // Until the rest arrives, what the list already said stands in for it
        const facts = el('dl');
        const told: Details['facts'] = [
            ['Director', title.directors.join(', ')],
            ['Cast', cast.join(', ')]
        ];
        showFacts(
            facts,
            told.filter(([, value]) => value)
        );
        void fetchDetails(type, title.id)
            .then(details => {
                showFacts(facts, details.facts);
                showSeasons(seasons, details.seasons);
                actions.append(
                    ...details.trailers.map((id, i) =>
                        outside(
                            i ? `▶ Trailer ${i + 1}` : '▶ Trailer',
                            `https://www.youtube.com/watch?v=${id}`,
                            'btn-action-pill'
                        )
                    )
                );
                if (type === 'series') next.textContent = nextLine({ ...details, checked: Date.now() }, Date.now());
                // A title found by searching came with little more than its name, and ratings can arrive meanwhile
                const full = withDetails(known.get(title.id) ?? title, details);
                about.textContent = aboutLine(full);
                plot.textContent = full.plot || 'No description yet.';
                known.set(full.id, full);
                if (picked?.title.id !== full.id) return;
                picked.title = full;
                showScores(full);
            })
            .catch(() => {
                // The panel keeps what it has
                plot.textContent ||= 'No description yet.';
            });

        const body = el('div', 'fs-detail-body');
        body.append(
            close,
            backdrop(title.id),
            el('h3', undefined, title.name),
            about,
            el('div', 'fs-scores'),
            actions,
            status,
            next,
            plot,
            offers,
            facts,
            seasons
        );

        panel.replaceChildren(body);
        panel.setAttribute('aria-label', title.name);
        panel.inert = false;
        split.classList.add('is-open');
        showScores(title);
        mark(title);

        const chosen = block.querySelector<HTMLElement>(`[data-id="${title.id}"]`);
        chosen?.classList.add('is-picked');
        if (chosen) lift(chosen);
        // Once the row has narrowed, it moves only if the panel took the card's place, and no further than it must
        window.setTimeout(() => {
            const list = req('.fs-strip', block);
            if (!chosen || picked?.title.id !== title.id || list.classList.contains('is-grid')) return;
            const covered = chosen.getBoundingClientRect().right + FADE_PX - list.getBoundingClientRect().right;
            if (covered > 0) list.scrollBy({ left: covered, behavior: scrollBehavior() });
        }, 280);
    }

    const render = (): void => {
        closeDetail();
        for (const block of blocks) {
            const list = req('.fs-strip', block);
            list.replaceChildren();
            list.scrollLeft = 0;
            depths.delete(block);
            if (!block.hidden) void fill(block);
        }
    };

    /** Shows other matches from the start of the row. Those on screen stay until the new ones are in. */
    const refill = (): void => {
        closeDetail();
        for (const block of blocks) {
            req('.fs-strip', block).scrollLeft = 0;
            void fill(block);
        }
    };

    /** Shows which tab and filters are in use; a search looks through everything, so none of them are then. */
    function showControls(): void {
        for (const button of tabs) {
            const isOn = !query && button.dataset['section'] === tab;
            button.classList.toggle('active', isOn);
            button.setAttribute('aria-selected', String(isOn));
        }
        stage.querySelectorAll<HTMLElement>('[data-pane]').forEach(pane => {
            pane.hidden = query !== '' || pane.dataset['pane'] !== tab;
        });
        stage.querySelectorAll<HTMLElement>('.fs-filters label[data-for]').forEach(label => {
            label.hidden = !label.dataset['for']?.split(' ').includes(tab);
        });
        for (const control of [genre, rating, year]) control.disabled = query !== '';
        for (const block of blocks) {
            block.hidden = !query && tab === 'following' && block.dataset['type'] !== 'series';
        }
    }

    function look(): void {
        const typed = search.value.trim().toLowerCase();
        // A single letter finds nothing worth showing
        const words = typed.length > 1 ? typed : '';
        if (words === query) return;
        const isNext = query !== '' && words !== '';
        query = words;
        showControls();
        if (isNext) refill();
        else render();
    }

    for (const block of blocks) {
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        initStrip(list);
        list.addEventListener('pointerover', event => {
            warm(event, typeOf(block));
        });
        list.addEventListener('click', event => {
            const chosen = (event.target as Element).closest<HTMLElement>('.fs-card');
            const title = known.get(chosen?.dataset['id'] ?? '');
            if (title && (event.target as Element).closest('.fs-watch')) {
                void toggleWatching(title);
                return;
            }
            if (title) {
                holding(chosen, () => {
                    if (picked?.block === block && picked.title.id === title.id) closeDetail();
                    else showTitle(title, block);
                });
                return;
            }
            const button = (event.target as Element).closest<HTMLButtonElement>('.fs-deeper');
            if (!button) return;
            button.disabled = true;
            req('span', button).textContent = 'Loading…';
            depths.set(block, (depths.get(block) ?? 0) + 1);
            void fill(block);
        });
        more.addEventListener('click', () => {
            more.setAttribute('aria-expanded', String(list.classList.toggle('is-grid')));
            void fill(block);
        });
    }

    split.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !picked) return;
        const { block, title } = picked;
        const card = block.querySelector<HTMLElement>(`[data-id="${title.id}"]`);
        holding(card, closeDetail);
        card?.querySelector<HTMLElement>('.fs-open')?.focus({ preventScroll: true });
    });

    // Anywhere but a poster or the panel itself shuts the panel, the gaps and the page around the tool included
    document.addEventListener('click', event => {
        if (!picked || (event.target as Element).closest('.fs-card, .fs-detail')) return;
        holding(picked.block.querySelector('.fs-card.is-picked'), closeDetail);
    });

    for (const button of tabs) {
        button.addEventListener('click', () => {
            tab = button.dataset['section'] ?? 'new';
            search.value = '';
            query = '';
            showControls();
            render();
            if (tab !== 'following') return;
            void refreshFollowing().then(hasNews => {
                if (!hasNews || query || tab !== 'following') return;
                for (const block of blocks) if (!block.hidden) void fill(block);
            });
        });
    }

    search.addEventListener('input', debounce(look, 300));
    // Enter or leaving the field does not wait
    search.addEventListener('change', look);
    search.addEventListener('keydown', event => {
        // Puts the keyboard of a phone away
        if (event.key === 'Enter') search.blur();
    });

    // Another genre has a list of its own to fetch, so its row starts over
    genre.addEventListener('change', render);
    for (const control of [rating, year]) control.addEventListener('change', refill);

    render();
}
