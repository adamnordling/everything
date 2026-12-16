import { el, req } from '../../core/dom';
import { initStrip } from '../../core/scrollStrip';
import { fetchPopular, fetchRecent, newest, topRated, type Title, type Type } from './catalog';
import './filmsSeries.css';
import template from './filmsSeriesView.html?raw';

const CACHE_KEY = 'everything:films-series:cache:';
const FRESH_MS = 60 * 60 * 1000;
/** A row holds this many; "Show all" lays out the rest. */
const IN_ROW = 20;

type Source = 'recent' | 'popular';

const pending = new Map<string, Promise<Title[]>>();

/** One fetch per list, kept for the tab: Popular and Top rated share theirs. */
function titlesOf(source: Source, type: Type): Promise<Title[]> {
    const key = `${CACHE_KEY}${source}:${type}`;
    try {
        const cached = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { at: number; titles: Title[] } | null;
        if (cached && Date.now() - cached.at < FRESH_MS) return Promise.resolve(cached.titles);
    } catch {
        // A broken or blocked cache only means fetching again
    }
    const waiting = pending.get(key);
    if (waiting) return waiting;
    const fetching = (source === 'recent' ? fetchRecent(type) : fetchPopular(type))
        .then(titles => {
            try {
                sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), titles }));
            } catch {
                // Storage is full or blocked
            }
            return titles;
        })
        .finally(() => pending.delete(key));
    pending.set(key, fetching);
    return fetching;
}

function card(title: Title): HTMLElement {
    const link = el('a', 'fs-card');
    link.href = `https://www.imdb.com/title/${title.id}/`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.draggable = false;

    const poster = el('span', 'fs-poster');
    const image = el('img');
    image.src = `https://images.metahub.space/poster/small/${title.id}/img`;
    // The name under it says the same
    image.alt = '';
    image.loading = 'lazy';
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

export function initFilmsSeries(stage: HTMLElement): void {
    stage.innerHTML = template;

    const genre = req<HTMLSelectElement>('#fs-genre', stage);
    const rating = req<HTMLSelectElement>('#fs-rating', stage);
    const tabs = [...stage.querySelectorAll<HTMLButtonElement>('#fs-tabs > button')];
    const blocks = [...stage.querySelectorAll<HTMLElement>('section[data-type]')];
    let tab = 'new';

    async function fill(block: HTMLElement): Promise<void> {
        const type: Type = block.dataset['type'] === 'series' ? 'series' : 'movie';
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        const asked = tab;
        // New releases are also among the popular ones, which more often have a rating already
        const sources: Source[] = asked === 'new' ? ['recent', 'popular'] : ['popular'];
        const got: Title[] = [];
        let waiting = sources.length;

        const draw = (): void => {
            const byId = new Map<string, Title>();
            for (const t of got) if (!byId.get(t.id)?.rating) byId.set(t.id, t);
            const titles = [...byId.values()];
            const ordered =
                asked === 'new' ? newest(titles, Date.now()) : asked === 'top' ? topRated(titles) : titles;
            const least = Number(rating.value);
            const found = ordered.filter(
                t =>
                    (!genre.value || t.genres.includes(genre.value)) &&
                    (least < 0 || (t.rating !== null && t.rating >= least))
            );
            const all = list.classList.contains('is-grid');
            const none = waiting
                ? 'Loading…'
                : got.length
                  ? 'Nothing matches these filters.'
                  : 'Could not be fetched. Try another tab and come back.';
            list.replaceChildren(
                ...(found.length ? (all ? found : found.slice(0, IN_ROW)).map(card) : [el('p', 'fs-note', none)])
            );
            more.hidden = !found.length;
            more.textContent = all ? 'Show less' : `Show all (${found.length})`;
        };

        more.hidden = true;
        list.replaceChildren(el('p', 'fs-note', 'Loading…'));
        await Promise.all(
            sources.map(async source => {
                try {
                    got.push(...(await titlesOf(source, type)));
                } catch {
                    // The other list, if there is one, still shows
                }
                waiting--;
                // Another tab may have been opened while this was on its way
                if (asked === tab) draw();
            })
        );
    }

    const render = (): void => {
        for (const block of blocks) {
            req('.fs-strip', block).scrollLeft = 0;
            void fill(block);
        }
    };

    for (const block of blocks) {
        const list = req('.fs-strip', block);
        const more = req<HTMLButtonElement>('.fs-more', block);
        initStrip(list);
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
            render();
        });
    }

    for (const control of [genre, rating]) control.addEventListener('change', render);

    render();
}
