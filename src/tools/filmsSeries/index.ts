import { el, req, scrollBehavior } from '../../core/dom';
import { initStrip } from '../../core/scrollStrip';
import { writeJson } from '../../core/storage';
import { fetchDetails, type Details } from './details';
import { fetchPopular, fetchRecent, fillRatings, newest, topRated, type Title, type Type } from './catalog';
import { readSeen, recommend, writeSeen, type Seen } from './seen';
import './filmsSeries.css';
import template from './filmsSeriesView.html?raw';

/** Kept between visits and shown at once; after 12 hours a new list is fetched behind the saved one. */
const CACHE_KEY = 'everything:films-series:cache:v4:';
const FRESH_MS = 12 * 60 * 60 * 1000;
/** This many posters of a row are fetched at once, the rest as they come near. */
const EAGER = 6;

type Source = 'recent' | 'popular';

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

function readCache(key: string): Cached | null {
    try {
        const cached = JSON.parse(localStorage.getItem(key) ?? 'null') as Cached | null;
        return cached && Array.isArray(cached.titles) ? cached : null;
    } catch {
        // A broken or blocked cache only means fetching again
        return null;
    }
}

/** Popular and Top rated share theirs. */
function fetchTitles(key: string, source: Source, type: Type, batch: number): Loading {
    const waiting = pending.get(key);
    if (waiting) return waiting;
    const list = (source === 'recent' ? fetchRecent : fetchPopular)(type, batch);
    const loading = {
        bare: list.then(({ titles }) => titles),
        rated: list
            .then(async ({ titles, complete }) => {
                const rated = await fillRatings(titles);
                if (complete) writeJson(key, { at: Date.now(), titles: rated });
                return rated;
            })
            .finally(() => pending.delete(key))
    };
    // Not every caller waits for both, and each reports a failure to the one that does
    for (const step of Object.values(loading)) step.catch(() => undefined);
    pending.set(key, loading);
    return loading;
}

/** Connects early to the hosts of the posters and of the lists behind the catalogue's redirect. */
function preconnect(): void {
    for (const [host, cors] of [
        ['https://images.metahub.space', false],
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

function card(title: Title, index: number, mine: number | undefined): HTMLElement {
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
    button.append(poster, el('span', 'fs-name', title.name), el('small', undefined, title.years));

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
    stage.innerHTML = template;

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
    /** How many times each row has been asked for more. */
    const depths = new Map<HTMLElement, number>();
    /** Counts the fills of each row, so that an earlier one that is still waiting does not draw over a later one. */
    const turns = new Map<HTMLElement, number>();

    async function fill(block: HTMLElement): Promise<void> {
        const type: Type = block.dataset['type'] === 'series' ? 'series' : 'movie';
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        const asked = tab;
        // New releases are also among the popular ones, which more often have a rating already
        const sources: Source[] =
            asked === 'seen' ? [] : asked === 'new' || asked === 'you' ? ['recent', 'popular'] : ['popular'];
        const depth = depths.get(block) ?? 0;
        const wanted = sources.flatMap(source =>
            Array.from({ length: depth + 1 }, (_, batch) => ({
                source,
                batch,
                key: `${CACHE_KEY}${source}:${type}:${batch}`
            }))
        );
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
            const byId = new Map<string, Title>();
            const arrived = wanted.flatMap(({ key }) => got.get(key) ?? []);
            for (const t of arrived) if (!byId.get(t.id)?.rating) byId.set(t.id, t);
            const titles = [...byId.values()];
            const mine = new Map(seen.map(s => [s.id, s.mine]));
            const ordered =
                asked === 'seen'
                    ? seen.filter(s => s.type === type).sort((a, b) => b.at - a.at)
                    : asked === 'new'
                      ? newest(titles, Date.now())
                      : asked === 'top'
                        ? topRated(titles)
                        : asked === 'you'
                          ? recommend(titles, seen)
                          : titles;
            // The top list is ordered by rating already, so there it is the age that is chosen
            const least = asked === 'top' || asked === 'seen' ? 0 : Number(rating.value);
            const since = asked === 'top' ? Number(year.value) : 0;
            const hiding = hideSeen.value !== '' && asked !== 'seen';
            const found = ordered.filter(
                t =>
                    (!genre.value || t.genres.includes(genre.value)) &&
                    (least < 0 || !least || (t.rating !== null && t.rating >= least)) &&
                    (!since || Number.parseInt(t.years, 10) >= since) &&
                    !(hiding && mine.has(t.id))
            );
            const all = list.classList.contains('is-grid');
            const none = waiting
                ? 'Loading…'
                : asked === 'seen' && !ordered.length
                  ? 'Nothing marked yet. Tap a poster and rate it.'
                  : asked !== 'seen' && !titles.length
                    ? 'Could not be fetched. Try another tab and come back.'
                    : asked === 'you' && !seen.some(s => s.mine > 3)
                      ? 'Rate a few you liked 4 or 5, and picks will show up here.'
                      : 'Nothing matches these filters.';
            for (const t of found) known.set(t.id, t);
            // A card that stays the same keeps its element, so that its poster does not blink
            const before = new Map(
                [...list.querySelectorAll<HTMLElement>('.fs-card')].map(c => [c.dataset['state'], c])
            );
            list.replaceChildren(
                ...(found.length
                    ? found.map((t, i) => {
                          const score = mine.get(t.id);
                          const state = [t.id, t.rating, score].join();
                          const element = before.get(state) ?? card(t, i, score);
                          element.dataset['state'] = state;
                          element.classList.toggle('is-picked', picked?.block === block && picked.title.id === t.id);
                          return element;
                      })
                    : [el('p', 'fs-note', none)])
            );
            // At the end of the row, so that it takes no height of its own
            if (!waiting && goesOn) list.append(loadMore());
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
            wanted.map(async ({ source, batch, key }) => {
                const add = (titles: Title[]): void => {
                    if (!got.has(key)) waiting--;
                    got.set(key, titles);
                    if (batch === depth && titles.length) goesOn = true;
                    drawSoon();
                };
                const cached = readCache(key);
                if (cached) add(cached.titles);
                if (cached && Date.now() - cached.at < FRESH_MS) return;
                try {
                    const { bare, rated } = fetchTitles(key, source, type, batch);
                    if (!cached && !shown) add(await bare);
                    const titles = await rated;
                    // Newer titles do not rearrange a row that someone is already in
                    if (cached && (list.scrollLeft > 0 || picked?.block === block)) return;
                    add(titles);
                } catch {
                    if (got.has(key)) return;
                    // The other lists still show, and this one can be asked for again
                    waiting--;
                    goesOn = true;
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
        if (!mine && tab === 'seen') closeDetail();
        else mark(saved ? '' : 'This browser could not save it, so it lasts only until you leave.');
        await fill(block);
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
        req('[role="status"]', panel).textContent = status;
    }

    function showDetails(into: HTMLElement, title: Title, details: Details): void {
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

        const about = [
            title.years,
            title.rating === null ? '' : `IMDb ${title.rating.toFixed(1)}`,
            title.runtime,
            title.genres.join(', ')
        ];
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

        const image = el('img', 'fs-backdrop');
        image.src = `https://images.metahub.space/background/medium/${title.id}/img`;
        image.alt = '';
        image.addEventListener('error', () => {
            image.remove();
        });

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
            })
            .catch(() => {
                // The panel keeps what it has
            });

        const body = el('div', 'fs-detail-body');
        body.append(
            close,
            image,
            el('h3', undefined, title.name),
            el('p', 'fs-note', about.filter(Boolean).join(' · ')),
            el('p', 'fs-ask', 'Seen it? Rate it'),
            scores,
            status,
            el('p', undefined, title.plot || 'No description yet.')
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
            void fill(block);
        }
    };

    for (const block of blocks) {
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        initStrip(list);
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
            for (const other of tabs) {
                other.classList.toggle('active', other === button);
                other.setAttribute('aria-selected', String(other === button));
            }
            stage.querySelectorAll<HTMLElement>('[data-pane]').forEach(pane => {
                pane.hidden = pane.dataset['pane'] !== tab;
            });
            stage.querySelectorAll<HTMLElement>('.fs-filters label[data-for]').forEach(label => {
                label.hidden = !label.dataset['for']?.split(' ').includes(tab);
            });
            render();
        });
    }

    for (const control of [genre, rating, year, hideSeen]) {
        control.addEventListener('change', () => {
            closeDetail();
            // What now matches starts at the beginning of the row
            for (const block of blocks) {
                req('.fs-strip', block).scrollLeft = 0;
                void fill(block);
            }
        });
    }

    render();
}
