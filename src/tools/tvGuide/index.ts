import { el, req } from '../../core/dom';
import {
    DAY_STARTS,
    GROUPS,
    LOGOS,
    listingTime,
    readProgrammes,
    select,
    type Channel,
    type Kind,
    type Programme
} from './guide';
import './tvGuide.css';
import template from './tvGuideView.html?raw';

const API = 'https://tvprogramidag.se/api/public/v1/channel/';
/** Kept for the tab, so that reloading does not run into the service's limit of 60 requests a minute. */
const CACHE_KEY = 'everything:tv-guide:cache:';
const FRESH_MS = 15 * 60 * 1000;
const AT_A_TIME = 4;
const SHOWN = 4;

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' });

async function fetchChannel(slug: string): Promise<Programme[]> {
    const key = CACHE_KEY + slug;
    try {
        const cached = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { at: number; data: unknown } | null;
        if (cached && Date.now() - cached.at < FRESH_MS) return readProgrammes(cached.data);
    } catch {
        // A broken or blocked cache only means fetching again
    }
    const response = await fetch(API + slug, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`${response.status}`);
    const data: unknown = await response.json();
    try {
        sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
    } catch {
        // Storage is full or blocked
    }
    return readProgrammes(data);
}

export function initTvGuide(stage: HTMLElement): void {
    stage.innerHTML = template;

    const day = req<HTMLSelectElement>('#tv-day', stage);
    const kind = req<HTMLSelectElement>('#tv-kind', stage);
    const time = req<HTMLSelectElement>('#tv-time', stage);
    const status = req('#tv-status', stage);

    /** Null once fetching has failed. */
    const listings = new Map<string, Programme[] | null>();
    const cards = new Map<string, HTMLElement>();
    let loadedAt = 0;
    let loading = false;

    const today = (): string => listingTime(Date.now()).day;
    const tomorrow = (): string => listingTime(Date.now() + 24 * 3600 * 1000).day;

    const hourNow = (): number => (Math.floor(listingTime(Date.now()).minute / 60) + DAY_STARTS) % 24;
    // In the order of a TV day, which starts in the morning and runs past midnight
    time.replaceChildren(
        ...Array.from({ length: 24 }, (_, i) => {
            const hour = (DAY_STARTS + i) % 24;
            return new Option(`${String(hour).padStart(2, '0')}:00`, String(hour));
        })
    );
    time.value = String(hourNow());
    /** Whether the time moves along with the clock: true until another hour is picked. */
    let follows = true;
    const setDays = (): void => {
        const picked = day.selectedIndex;
        day.replaceChildren(new Option('Today', today()), new Option('Tomorrow', tomorrow()));
        day.selectedIndex = Math.max(0, picked);
    };
    setDays();

    function row(p: Programme): HTMLElement {
        const now = Date.now();
        const item = el('details', 'tv-row');
        item.dataset['start'] = String(p.start);
        const summary = el('summary');
        const title = el('span', 'tv-title', p.title);
        if (p.category === 'Filmer') title.append(el('small', undefined, 'Film'));
        summary.append(el('time', undefined, clock.format(p.start)), title);
        if (p.start <= now && now < p.end) {
            item.classList.add('is-on');
            const bar = el('i', 'tv-progress');
            bar.style.width = `${Math.round(((now - p.start) / (p.end - p.start)) * 100)}%`;
            summary.append(bar);
        }
        item.append(
            summary,
            el('p', undefined, `${clock.format(p.start)}–${clock.format(p.end)}. ${p.description}`.trim())
        );
        return item;
    }

    function renderChannel(slug: string): void {
        const card = cards.get(slug);
        if (!card) return;
        const list = req('.tv-list', card);
        const programmes = listings.get(slug);
        if (programmes === undefined || programmes === null) {
            list.replaceChildren(el('p', 'tv-empty', programmes === null ? 'Not available right now.' : 'Loading…'));
            card.hidden = false;
            return;
        }
        // The current hour today means from this very minute, leaving out what has already ended
        const hour = Number(time.value);
        const fromHour = day.value === today() && hour === hourNow() ? null : hour;
        const chosen = select(programmes, { day: day.value, kind: kind.value as Kind, fromHour }, Date.now());
        // What the reader has unfolded stays so when the list is redrawn
        const unfolded = new Set([...list.querySelectorAll<HTMLElement>('details[open]')].map(d => d.dataset['start']));
        // A channel with no film or series to offer just steps aside
        card.hidden = !chosen.length && kind.value !== '';
        list.replaceChildren(
            ...(chosen.length ? chosen.slice(0, SHOWN).map(row) : [el('p', 'tv-empty', 'Nothing listed.')])
        );
        list.querySelectorAll('details').forEach(d => {
            d.open = unfolded.has(d.dataset['start']);
        });
    }

    function render(): void {
        cards.forEach((_, slug) => {
            renderChannel(slug);
        });
        req('#tv-groups', stage)
            .querySelectorAll<HTMLElement>('section')
            .forEach(section => {
                section.hidden = !section.querySelector('.tv-channel:not([hidden])');
            });
    }

    function heading(channel: Channel): HTMLElement {
        const title = el('h3');
        if (channel.logo) {
            const logo = el('img', 'tv-logo');
            logo.src = LOGOS + channel.logo;
            // The name beside it says the same
            logo.alt = '';
            logo.loading = 'lazy';
            logo.addEventListener('error', () => {
                logo.remove();
            });
            title.append(logo);
        }
        title.append(channel.name);
        return title;
    }

    req('#tv-groups', stage).replaceChildren(
        ...GROUPS.map(group => {
            const section = el('section');
            const grid = el('div', 'tv-grid');
            for (const channel of group.channels) {
                const card = el('article', 'tv-channel');
                card.append(heading(channel), el('div', 'tv-list'));
                cards.set(channel.slug, card);
                grid.append(card);
            }
            section.append(el('h2', undefined, group.name), grid);
            return section;
        })
    );

    async function load(): Promise<void> {
        if (loading) return;
        loading = true;
        loadedAt = Date.now();
        const waiting = [...cards.keys()];
        const work = async (): Promise<void> => {
            for (let slug = waiting.shift(); slug; slug = waiting.shift()) {
                try {
                    listings.set(slug, await fetchChannel(slug));
                } catch {
                    // Keeps what was shown before, if anything was
                    if (!listings.get(slug)) listings.set(slug, null);
                }
                render();
            }
        };
        await Promise.all(Array.from({ length: AT_A_TIME }, work));
        loading = false;
        const failed = [...listings.values()].filter(l => l === null).length;
        status.textContent =
            failed === cards.size ? 'The listings could not be fetched. Try again in a minute.' : '';
    }

    for (const control of [day, kind]) control.addEventListener('change', render);
    time.addEventListener('change', () => {
        follows = Number(time.value) === hourNow();
        render();
    });

    // Keeps "now" true while the guide is on screen
    window.setInterval(() => {
        if (document.hidden || !stage.offsetParent) return;
        setDays();
        if (follows) time.value = String(hourNow());
        render();
        // What failed, likely on the request limit, is tried again a minute later
        const failed = [...listings.values()].includes(null);
        if (failed || Date.now() - loadedAt > FRESH_MS) void load();
    }, 60_000);

    render();
    void load();
}
