import { el, req } from '../../core/dom';
import { initStrip } from '../../core/scrollStrip';
import { fetchPopular, fetchRecent, newest, topRated, type Title, type Type } from './catalog';
import './filmsSeries.css';
import template from './filmsSeriesView.html?raw';

/** Kept between visits: films and series are not released by the hour. */
const CACHE_KEY = 'everything:films-series:cache:v1:';
const FRESH_MS = 12 * 60 * 60 * 1000;
/** This many posters of a row are fetched at once, the rest as they come near. */
const EAGER = 6;

type Source = 'recent' | 'popular';

interface Cached {
    at: number;
    titles: Title[];
}

const pending = new Map<string, Promise<Title[]>>();

function readCache(key: string): Cached | null {
    try {
        const cached = JSON.parse(localStorage.getItem(key) ?? 'null') as Cached | null;
        return cached && Array.isArray(cached.titles) ? cached : null;
    } catch {
        // A broken or blocked cache only means fetching again
        return null;
    }
}

/** One fetch per list in 12 hours: Popular and Top rated share theirs. */
function titlesOf(source: Source, type: Type, batch: number): Promise<Title[]> {
    const key = `${CACHE_KEY}${source}:${type}:${batch}`;
    const cached = readCache(key);
    if (cached && Date.now() - cached.at < FRESH_MS) return Promise.resolve(cached.titles);
    const waiting = pending.get(key);
    if (waiting) return waiting;
    const fetching = (source === 'recent' ? fetchRecent : fetchPopular)(type, batch)
        .then(({ titles, complete }) => {
            if (complete) {
                try {
                    localStorage.setItem(key, JSON.stringify({ at: Date.now(), titles }));
                } catch {
                    // Storage is full or blocked
                }
            }
            return titles;
        })
        .catch((error: unknown) => {
            // An old list is better than none
            if (cached) return cached.titles;
            throw error;
        })
        .finally(() => pending.delete(key));
    pending.set(key, fetching);
    return fetching;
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

function card(title: Title, index: number): HTMLElement {
    const link = el('a', 'fs-card');
    link.href = `https://www.imdb.com/title/${title.id}/`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.draggable = false;
    // The name is cut to one line under the poster
    link.title = title.name;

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

    link.append(poster, el('span', 'fs-name', title.name), el('small', undefined, title.years));
    return link;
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
    const tabs = [...stage.querySelectorAll<HTMLButtonElement>('#fs-tabs > button')];
    const blocks = [...stage.querySelectorAll<HTMLElement>('section[data-type]')];
    let tab = 'new';
    /** How many times each row has been asked for more. */
    const depths = new Map<HTMLElement, number>();

    async function fill(block: HTMLElement): Promise<void> {
        const type: Type = block.dataset['type'] === 'series' ? 'series' : 'movie';
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        const asked = tab;
        const depth = depths.get(block) ?? 0;
        // New releases are also among the popular ones, which more often have a rating already
        const sources: Source[] = asked === 'new' ? ['recent', 'popular'] : ['popular'];
        const got: Title[] = [];
        const wanted = sources.flatMap(source => Array.from({ length: depth + 1 }, (_, batch) => ({ source, batch })));
        let waiting = wanted.length;
        /** Whether the last step found anything, so that there may be more after it. */
        let goesOn = false;

        const draw = (): void => {
            const byId = new Map<string, Title>();
            for (const t of got) if (!byId.get(t.id)?.rating) byId.set(t.id, t);
            const titles = [...byId.values()];
            const ordered =
                asked === 'new' ? newest(titles, Date.now()) : asked === 'top' ? topRated(titles) : titles;
            // The top list is ordered by rating already, so there it is the age that is chosen
            const least = asked === 'top' ? 0 : Number(rating.value);
            const since = asked === 'top' ? Number(year.value) : 0;
            const found = ordered.filter(
                t =>
                    (!genre.value || t.genres.includes(genre.value)) &&
                    (least < 0 || (t.rating !== null && t.rating >= least)) &&
                    (!since || Number.parseInt(t.years, 10) >= since)
            );
            const all = list.classList.contains('is-grid');
            const none = waiting
                ? 'Loading…'
                : got.length
                  ? 'Nothing matches these filters.'
                  : 'Could not be fetched. Try another tab and come back.';
            list.replaceChildren(...(found.length ? found.map(card) : [el('p', 'fs-note', none)]));
            // At the end of the row, so that it takes no height of its own
            if (!waiting && goesOn) list.append(loadMore());
            more.hidden = !found.length;
            more.textContent = all ? 'Show less' : `Show all (${found.length})`;
        };

        // What is already shown stays while more is on its way
        if (!depth) {
            more.hidden = true;
            list.replaceChildren(el('p', 'fs-note', 'Loading…'));
        }
        await Promise.all(
            wanted.map(async ({ source, batch }) => {
                try {
                    const titles = await titlesOf(source, type, batch);
                    got.push(...titles);
                    if (batch === depth && titles.length) goesOn = true;
                } catch {
                    // The other lists still show, and this one can be asked for again
                    goesOn = true;
                }
                waiting--;
                // Another tab may have been opened while this was on its way
                if (asked === tab && (!depth || !waiting)) draw();
            })
        );
    }

    const render = (): void => {
        for (const block of blocks) {
            req('.fs-strip', block).scrollLeft = 0;
            depths.delete(block);
            void fill(block);
        }
    };

    for (const block of blocks) {
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        initStrip(list);
        list.addEventListener('click', event => {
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
                label.hidden = label.dataset['for'] !== (tab === 'top' ? 'year' : 'rating');
            });
            render();
        });
    }

    for (const control of [genre, rating, year]) {
        control.addEventListener('change', () => {
            for (const block of blocks) void fill(block);
        });
    }

    render();
}
