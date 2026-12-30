import { debounce, el, req, savesData, scrollBehavior } from '../../core/dom';
import { initStrip } from '../../core/scrollStrip';
import { writeJson } from '../../core/storage';
import { fetchDetails, withDetails, type Details } from './details';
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
import { bySoonest, nextLine, readFollowing, refreshFollowing, writeFollowing } from './following';
import { completeSeen, readSeen, recommend, writeSeen, type Seen } from './seen';
import './filmsSeries.css';
import template from './filmsSeriesView.html?raw';

const CACHES = 'everything:films-series:cache:';
/** Kept between visits and shown at once; after 12 hours a new list is fetched behind the saved one. */
const CACHE_KEY = `${CACHES}v5:`;
const FRESH_MS = 12 * 60 * 60 * 1000;
/** This many posters of a row are fetched at once, the rest as they come near. */
const EAGER = 6;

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

/** A list on its way: first as the catalogue has it, then with the ratings it lacks. */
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
            .then(async ({ titles, complete }) => {
                const rated = await fillRatings(titles);
                const cached: Cached = { at: Date.now(), titles: rated };
                if (complete && (source === 'genre' || source === 'search')) passing.set(key, cached);
                else if (complete) writeJson(key, cached);
                return rated;
            })
            .finally(() => pending.delete(key))
    };
    // Not every caller waits for both, and each reports a failure to the one that does
    for (const step of Object.values(loading)) step.catch(() => undefined);
    pending.set(key, loading);
    return loading;
}

/** Connects early to the hosts of the posters, old and new, and of the lists behind the catalogue's redirect. */
function preconnect(): void {
    for (const [host, cors] of [
        ['https://images.metahub.space', false],
        ['https://live.metahub.space', false],
        ['https://cinemeta-catalogs.strem.io', true]
    ] as const) {
        if (document.head.querySelector(`link[rel="preconnect"][href="${host}"]`)) continue;
        const link = el('link');
        link.rel = 'preconnect';
        link.href = host;
        if (cors) link.crossOrigin = 'anonymous';
        document.head.append(link);
    }
}

/** Five dots, as many filled as the rating and in its colour. */
function dots(mine: number): HTMLElement {
    const row = el('span', 'fs-dots');
    row.dataset['score'] = String(mine);
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', `My rating: ${mine} of 5`);
    for (let i = 1; i <= 5; i++) row.append(el('i', i <= mine ? 'is-filled' : undefined));
    return row;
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

/** Fetches the picture of a title that is pointed at, so that it is there when the title is opened. */
function warmBackdrop(event: Event): void {
    const id = (event.target as Element).closest<HTMLElement>('.fs-card')?.dataset['id'];
    if (!id || warmed.has(id) || savesData()) return;
    warmed.add(id);
    new Image().src = backdropUrl(id, 'small');
}

const aboutLine = (title: Title): string =>
    [
        title.years,
        title.rating === null ? '' : `IMDb ${title.rating.toFixed(1)}`,
        title.runtime,
        title.genres.join(', ')
    ]
        .filter(Boolean)
        .join(' · ');

function card(title: Title, index: number, mine: number | undefined, line: string): HTMLElement {
    const button = el('button', 'fs-card');
    button.type = 'button';
    button.dataset['id'] = title.id;
    button.draggable = false;
    // The name is cut to one line under the poster
    button.title = title.name;

    const poster = el('span', 'fs-poster');
    const image = el('img');
    image.src = `https://images.metahub.space/poster/small/${title.id}/img`;
    // The name under it says the same
    image.alt = '';
    image.loading = index < EAGER ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.draggable = false;
    image.addEventListener('error', () => {
        image.remove();
    });
    const rating = el('span', 'fs-rating');
    rating.append(el('b', undefined, title.rating?.toFixed(1) ?? '–'), ' IMDb');
    poster.append(image, rating);
    button.append(poster, el('span', 'fs-name', title.name), el('small', undefined, line));

    if (mine) {
        button.classList.add('is-seen');
        const check = el('span', 'fs-check', '✓');
        check.setAttribute('role', 'img');
        check.setAttribute('aria-label', 'Seen');
        poster.append(check);
        button.append(dots(mine));
    }
    return button;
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
    const hideSeen = req<HTMLSelectElement>('#fs-seen', stage);
    const split = req('.fs-split', stage);
    const panel = req('.fs-detail', stage);
    let seen: Seen[] = readSeen();
    /** What the open panel is about, and the row it belongs to. */
    let picked: { title: Title; type: Type; block: HTMLElement } | undefined;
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

    /** Completes what was marked as seen before all of it was known. */
    function learn(titles: readonly Title[]): void {
        const completed = completeSeen(readSeen(), titles);
        if (!completed) return;
        seen = completed;
        writeSeen(completed);
    }

    async function fill(block: HTMLElement): Promise<void> {
        const type: Type = block.dataset['type'] === 'series' ? 'series' : 'movie';
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        const asked = query ? 'search' : tab;
        const chosen = query ? '' : genre.value;
        const sources: Source[] = [];
        if (asked === 'search') sources.push('search');
        else if (asked !== 'seen' && asked !== 'following') {
            // New releases are also among the popular ones, which more often have a rating already
            if (asked === 'new' || asked === 'you') sources.push('recent');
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
            const mine = new Map(seen.map(s => [s.id, s.mine]));
            const followed = asked === 'following' ? bySoonest(readFollowing(), now) : [];
            const lines = new Map(followed.map(f => [f.id, nextLine(f, now)]));
            const ordered =
                asked === 'seen'
                    ? seen.filter(s => s.type === type).sort((a, b) => b.at - a.at)
                    : asked === 'following'
                      ? followed
                      : asked === 'new'
                        ? newest(titles, now)
                        : asked === 'top'
                          ? topRated(titles)
                          : asked === 'you'
                            ? recommend(titles, seen)
                            : titles;
            const browsing = !['seen', 'following', 'search'].includes(asked);
            // The top list is ordered by rating already, so there it is the age that is chosen
            const least = browsing && asked !== 'top' ? Number(rating.value) : 0;
            const since = asked === 'top' ? Number(year.value) : 0;
            const hiding = browsing && hideSeen.value !== '';
            const found = ordered.filter(
                t =>
                    (!chosen || t.genres.includes(chosen)) &&
                    (least < 0 || !least || (t.rating !== null && t.rating >= least)) &&
                    (!since || Number.parseInt(t.years, 10) >= since) &&
                    !(hiding && mine.has(t.id))
            );
            const all = list.classList.contains('is-grid');
            const none = waiting
                ? 'Loading…'
                : asked === 'search' && got.size
                  ? 'Nothing found.'
                  : asked === 'search'
                    ? 'Could not be fetched. Try again in a moment.'
                    : asked === 'seen' && !ordered.length
                      ? 'Nothing marked yet. Tap a poster and rate it.'
                      : asked === 'following' && !ordered.length
                        ? 'Nothing followed yet. Open a series and press Follow.'
                        : browsing && !titles.length
                          ? 'Could not be fetched. Try another tab and come back.'
                          : asked === 'you' && !seen.some(s => s.mine > 3)
                            ? 'Rate a few you liked 4 or 5, and picks will show up here.'
                            : 'Nothing matches these filters.';
            // A search knows only names and years, so it does not replace what another list told
            for (const t of found) if (t.genres.length || !known.get(t.id)?.genres.length) known.set(t.id, t);
            // A card that stays the same keeps its element, so that its poster does not blink
            const before = new Map(
                [...list.querySelectorAll<HTMLElement>('.fs-card')].map(c => [c.dataset['state'], c])
            );
            list.replaceChildren(
                ...(found.length
                    ? found.map((t, i) => {
                          // Among those followed it is the next episode that counts, seen or not
                          const score = asked === 'following' ? undefined : mine.get(t.id);
                          const line = lines.get(t.id) ?? t.years;
                          const state = [t.id, t.rating, score, line].join();
                          const element = before.get(state) ?? card(t, i, score, line);
                          element.dataset['state'] = state;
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
                    got.set(key, titles);
                    learn(titles);
                    if (source !== 'search' && batch === depth && titles.length) goesOn = true;
                    drawSoon();
                };
                const cached = readCache(key);
                if (cached) add(cached.titles);
                if (cached && Date.now() - cached.at < FRESH_MS) return;
                try {
                    const { bare, rated } = fetchTitles(entry);
                    // While someone types, the matches matter more than their ratings
                    if (!cached && (!shown || source === 'search')) add(await bare);
                    const titles = await rated;
                    // Newer titles do not rearrange a row that someone is already in
                    if (cached && (list.scrollLeft > 0 || picked?.block === block)) return;
                    add(titles);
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
        window.scrollBy({ top: card.getBoundingClientRect().top - before, behavior: 'instant' });
    }

    function closeDetail(): void {
        if (!picked) return;
        const { block } = picked;
        picked = undefined;
        split.classList.remove('is-open');
        panel.inert = true;
        block.querySelector('.fs-card.is-picked')?.classList.remove('is-picked');
    }

    /** Saves a rating, or with none takes the title off the seen list. */
    async function rate(mine: number): Promise<void> {
        if (!picked) return;
        const { title, type, block } = picked;
        const before = seen.find(s => s.id === title.id);
        // Read again first, as another tab of the site may have added to it
        seen = readSeen().filter(s => s.id !== title.id);
        if (mine) seen.push({ ...title, type, mine, at: before?.at ?? Date.now() });
        const saved = writeSeen(seen);
        // What has left the list it was opened from has nothing to stay open beside
        if (!mine && tab === 'seen' && !query) closeDetail();
        else mark(saved ? '' : 'This browser could not save it, so it lasts only until you leave.');
        await fill(block);
    }

    /** Starts or stops following the series in the open panel. */
    async function follow(): Promise<void> {
        const open = picked;
        if (!open) return;
        const { title, block } = open;
        const before = readFollowing();
        const others = before.filter(f => f.id !== title.id);
        const stops = others.length < before.length;
        const saved = writeFollowing(stops ? others : [...before, { ...title, status: '', upcoming: [], checked: 0 }]);
        const isListed = tab === 'following' && !query;
        // As with a rating that is taken back
        if (stops && saved && isListed) closeDetail();
        else mark(saved ? '' : 'This browser could not save it.');
        if (saved && !stops) {
            await refreshFollowing();
            if (picked?.title.id === title.id) mark('');
        }
        if (isListed) await fill(block);
    }

    /** Shows in the open panel what the reader has made of its title. */
    function mark(status: string): void {
        if (!picked) return;
        const mine = seen.find(s => s.id === picked?.title.id)?.mine ?? 0;
        const scores = req('.fs-scores', panel);
        scores.dataset['score'] = String(mine);
        [...scores.children].forEach((button, i) => {
            button.classList.toggle('is-filled', i < mine);
            button.setAttribute('aria-pressed', String(i + 1 === mine));
        });
        req('.fs-unseen', panel).hidden = !mine;
        const followed = readFollowing().find(f => f.id === picked?.title.id);
        const toggle = req('.fs-follow button', panel);
        toggle.textContent = followed ? '✓ Following' : '+ Follow';
        toggle.title = followed ? 'Stop following' : '';
        toggle.classList.toggle('highlight', !!followed);
        req('.fs-follow span', panel).textContent = followed
            ? nextLine(followed, Date.now())
            : 'Shows its next episode on the dashboard';
        req('[role="status"]', panel).textContent = status;
    }

    function showDetails(
        into: HTMLElement,
        title: Title,
        details: Pick<Details, 'facts' | 'seasons' | 'trailers'>
    ): void {
        const outside = (name: string, href: string): HTMLAnchorElement => {
            const link = el('a', undefined, `${name} ↗`);
            link.href = href;
            link.target = '_blank';
            link.rel = 'noopener';
            return link;
        };
        const links = el('p', 'fs-links');
        links.append(
            ...details.trailers.map((id, i) =>
                outside(i ? `Trailer ${i + 1}` : 'Trailer', `https://www.youtube.com/watch?v=${id}`)
            ),
            outside('Where to watch', `https://www.justwatch.com/se/search?q=${encodeURIComponent(title.name)}`)
        );
        const table = (rows: Details['facts']): HTMLElement => {
            const list = el('dl');
            for (const [name, value] of rows) list.append(el('dt', undefined, name), el('dd', undefined, value));
            return list;
        };
        into.replaceChildren(
            links,
            ...(details.seasons.length ? [el('h4', undefined, 'Seasons'), table(details.seasons)] : []),
            table(details.facts)
        );
    }

    function showTitle(title: Title, block: HTMLElement): void {
        closeDetail();
        picked = { title, type: block.dataset['type'] === 'series' ? 'series' : 'movie', block };

        const close = el('button', 'fs-close', '×');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close');
        close.addEventListener('click', () => {
            holding(picked?.block.querySelector('.fs-card.is-picked') ?? null, closeDetail);
        });

        const about = el('p', 'fs-note', aboutLine(title));
        const plot = el('p', undefined, title.plot);
        const cast = title.people.filter(p => !title.directors.includes(p));

        const scores = el('div', 'fs-scores');
        scores.setAttribute('role', 'group');
        scores.setAttribute('aria-label', 'Seen it? Rate it');
        for (let i = 1; i <= 5; i++) {
            const button = el('button', undefined, String(i));
            button.type = 'button';
            button.setAttribute('aria-label', `${i} of 5`);
            button.addEventListener('click', () => {
                void rate(i);
            });
            scores.append(button);
        }
        const unseen = el('button', 'fs-unseen', 'Not seen');
        unseen.type = 'button';
        unseen.addEventListener('click', () => {
            void rate(0);
        });

        const link = el('a', undefined, 'Open on IMDb ↗');
        link.href = `https://www.imdb.com/title/${title.id}/`;
        link.target = '_blank';
        link.rel = 'noopener';

        const status = el('p', 'fs-note');
        status.setAttribute('role', 'status');

        const following = el('div', 'fs-follow');
        following.hidden = picked.type !== 'series';
        const toggle = el('button', 'btn-action-pill');
        toggle.type = 'button';
        toggle.addEventListener('click', () => {
            void follow();
        });
        following.append(toggle, el('span', 'fs-note'));

        // Until the rest arrives, what the list already said stands in for it
        const more = el('div', 'fs-more-facts');
        const facts: Details['facts'] = [
            ['Director', title.directors.join(', ')],
            ['Cast', cast.join(', ')]
        ];
        showDetails(more, title, { facts: facts.filter(([, value]) => value), seasons: [], trailers: [] });
        void fetchDetails(picked.type, title.id)
            .then(details => {
                showDetails(more, title, details);
                // A title found by searching came with little more than its name
                const full = withDetails(title, details);
                about.textContent = aboutLine(full);
                plot.textContent = full.plot || 'No description yet.';
                known.set(full.id, full);
                learn([full]);
                if (picked?.title.id === full.id) picked.title = full;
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
            following,
            el('p', 'fs-ask', 'Seen it? Rate it'),
            scores,
            status,
            plot
        );
        const actions = el('div', 'fs-actions');
        actions.append(link, unseen);
        body.append(more, actions);

        panel.replaceChildren(body);
        panel.setAttribute('aria-label', title.name);
        panel.inert = false;
        split.classList.add('is-open');
        mark('');

        const chosen = block.querySelector<HTMLElement>(`[data-id="${title.id}"]`);
        chosen?.classList.add('is-picked');
        // Once the row has narrowed, the card that was tapped moves to its start
        window.setTimeout(() => {
            if (picked?.title.id === title.id && !split.querySelector('.is-grid'))
                chosen?.scrollIntoView({ block: 'nearest', inline: 'start', behavior: scrollBehavior() });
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
        for (const control of [genre, rating, year, hideSeen]) control.disabled = query !== '';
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
        list.addEventListener('pointerover', warmBackdrop);
        list.addEventListener('click', event => {
            const chosen = (event.target as Element).closest<HTMLElement>('.fs-card');
            const title = known.get(chosen?.dataset['id'] ?? '');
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
        card?.focus({ preventScroll: true });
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
    for (const control of [rating, year, hideSeen]) control.addEventListener('change', refill);

    render();
}
