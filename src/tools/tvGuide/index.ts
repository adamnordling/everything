import { el, req, savesData } from '../../core/dom';
import { createSectionRail } from '../../core/sectionRail';
import { dropOld, openCache, savedFirst, type SavedText } from '../../core/timedCache';
import {
    DAY_STARTS,
    GROUPS,
    LOGOS,
    listingTime,
    readProgrammes,
    select,
    sportOf,
    type Channel,
    type Kind,
    type Programme
} from './guide';
import { RELEASES_URL, readReleases, type Release } from './streaming';
import './tvGuide.css';
import template from './tvGuideView.html?raw';

const API = 'https://tvprogramidag.se/api/public/v1/channel/';
/** Kept between visits, so that the guide is there at once and stays within the service's 60 requests a minute. */
const STORE = 'everything-tv-guide-v1';
const FRESH_MS = 15 * 60 * 1000;
/** Listings reach about two days ahead, so for this long a saved one still holds today. */
const USABLE_MS = 24 * 3600 * 1000;
const SHOWN = 4;

const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' });

let opened: Promise<Cache | undefined> | undefined;

async function open(): Promise<Cache | undefined> {
    const store = await openCache(STORE);
    if (store) void dropOld(store, USABLE_MS).catch(() => undefined);
    return store;
}

const ask = async (url: string, check: (text: string) => unknown): Promise<SavedText> =>
    savedFirst(await (opened ??= open()), url, {
        maxAgeMs: FRESH_MS,
        usableMs: USABLE_MS,
        timeoutMs: 15_000,
        check
    });

const programmesIn = (text: string): Programme[] => readProgrammes(JSON.parse(text));

function releasesIn(text: string): Release[] {
    const releases = readReleases(JSON.parse(text));
    if (!releases.length) throw new Error('empty');
    return releases;
}

export function initTvGuide(stage: HTMLElement): void {
    stage.innerHTML = template;

    const day = req<HTMLSelectElement>('#tv-day', stage);
    const kind = req<HTMLSelectElement>('#tv-kind', stage);
    const time = req<HTMLSelectElement>('#tv-time', stage);
    const sport = req<HTMLSelectElement>('#tv-sport', stage);
    const status = req('#tv-status', stage);
    const sports = req('#tv-sports', stage);
    const streaming = req('#tv-streaming', stage);
    const tabs = [...stage.querySelectorAll<HTMLButtonElement>('#tv-tabs > button')];
    let section = 'channels';
    let releasedAt = 0;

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
        const option = (name: string, value: string): HTMLOptionElement =>
            new Option(`${name} ${date.format(Date.parse(`${value}T12:00:00Z`))}`, value);
        day.replaceChildren(option('Today', today()), option('Tomorrow', tomorrow()));
        day.selectedIndex = Math.max(0, picked);
    };
    setDays();

    function row(p: Programme): HTMLElement {
        const now = Date.now();
        const item = el('details', 'tv-row');
        item.dataset['key'] = String(p.start);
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

    /** What the reader has unfolded stays so when a list is redrawn. */
    function redraw(list: HTMLElement, nodes: HTMLElement[]): void {
        const unfolded = new Set([...list.querySelectorAll<HTMLElement>('details[open]')].map(d => d.dataset['key']));
        list.replaceChildren(...nodes);
        list.querySelectorAll('details').forEach(d => {
            d.open = unfolded.has(d.dataset['key']);
        });
    }

    /** The current hour today means from this very minute, leaving out what has already ended. */
    function chosenFrom(): number | null {
        const hour = Number(time.value);
        return day.value === today() && hour === hourNow() ? null : hour;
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
        const chosen = select(
            programmes,
            { day: day.value, kind: kind.value as Kind, fromHour: chosenFrom() },
            Date.now()
        );
        // A channel with no film or series to offer just steps aside
        card.hidden = !chosen.length && kind.value !== '';
        redraw(list, chosen.length ? chosen.slice(0, SHOWN).map(row) : [el('p', 'tv-empty', 'Nothing listed.')]);
    }

    function renderSports(): void {
        const choice = { day: day.value, kind: '' as const, fromHour: chosenFrom() };
        const found = GROUPS.flatMap(group => group.channels)
            .flatMap(channel =>
                select(listings.get(channel.slug) ?? [], choice, Date.now())
                    .filter(p => p.category === 'Sport')
                    .filter(p => !sport.value || sportOf(p.title, channel.name) === sport.value)
                    .map(programme => ({ channel, programme }))
            )
            .sort((a, b) => a.programme.start - b.programme.start);
        const rows = found.map(({ channel, programme }) => {
            const item = row(programme);
            item.dataset['key'] = `${channel.slug} ${programme.start}`;
            req('.tv-title', item).after(el('span', 'tv-where', channel.name));
            return item;
        });
        const none = listings.size < cards.size ? 'Loading…' : 'No sport listed.';
        redraw(sports, rows.length ? rows : [el('p', 'tv-empty', none)]);
    }

    const setRail = createSectionRail(stage, 'Channels');

    /** The channel groups still showing, while on the channels tab. */
    function updateRail(): void {
        const visible = req('#tv-groups', stage).querySelectorAll<HTMLElement>(':scope > section:not([hidden])');
        const groups = section === 'channels' ? [...visible] : [];
        setRail(groups.map(target => ({ label: target.querySelector('h2')?.textContent ?? '', target })));
    }

    function render(slugs: Iterable<string> = cards.keys()): void {
        for (const slug of slugs) renderChannel(slug);
        req('#tv-groups', stage)
            .querySelectorAll<HTMLElement>('section')
            .forEach(group => {
                group.hidden = !group.querySelector('.tv-channel:not([hidden])');
            });
        if (section === 'sports') renderSports();
        updateRail();
    }

    /** Channels that have come in since the last frame: drawing them together keeps the page quick. */
    const arrived = new Set<string>();

    function arrive(slug: string, programmes: Programme[] | null): void {
        listings.set(slug, programmes);
        if (!arrived.size) {
            requestAnimationFrame(() => {
                const slugs = [...arrived];
                arrived.clear();
                render(slugs);
            });
        }
        arrived.add(slug);
    }

    function renderReleases(releases: Release[]): void {
        streaming.replaceChildren(
            ...releases.map(r => {
                const link = el('a', 'tv-stream');
                link.href = r.url;
                link.target = '_blank';
                link.rel = 'noopener';
                const added = r.added === null ? '' : date.format(r.added);
                const about = [added, r.episode, 'svtplay.se ↗'].filter(Boolean);
                link.append(el('strong', undefined, r.title), el('span', undefined, about.join(' · ')));
                return link;
            })
        );
    }

    async function loadReleases(): Promise<void> {
        if (Date.now() - releasedAt < FRESH_MS) return;
        releasedAt = Date.now();
        if (!streaming.querySelector('a')) streaming.replaceChildren(el('p', 'tv-empty', 'Loading…'));
        try {
            const { text, newer } = await ask(RELEASES_URL, releasesIn);
            renderReleases(releasesIn(text));
            const found = await newer;
            if (found !== undefined && found !== text) renderReleases(releasesIn(found));
        } catch {
            // Tried again when the tab is next opened
            releasedAt = 0;
            if (!streaming.querySelector('a'))
                streaming.replaceChildren(el('p', 'tv-empty', 'SVT Play could not be reached right now.'));
        }
    }

    function show(next: string): void {
        section = next;
        for (const tab of tabs) {
            const active = tab.dataset['section'] === next;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', String(active));
        }
        stage.querySelectorAll<HTMLElement>('[data-pane]').forEach(pane => {
            pane.hidden = !pane.dataset['pane']?.split(' ').includes(next);
        });
        stage.querySelectorAll<HTMLElement>('.tv-filters label[data-for]').forEach(label => {
            label.hidden = label.dataset['for'] !== next;
        });
        req('.tv-filters', stage).hidden = next === 'streaming';
        status.hidden = next === 'streaming';
        if (next === 'streaming') {
            void loadReleases();
            updateRail();
        } else render();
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
            const block = el('section');
            const grid = el('div', 'tv-grid');
            for (const channel of group.channels) {
                const card = el('article', 'tv-channel');
                card.append(heading(channel), el('div', 'tv-list'));
                cards.set(channel.slug, card);
                grid.append(card);
            }
            block.append(el('h2', undefined, group.name), grid);
            return block;
        })
    );

    async function load(): Promise<void> {
        if (loading) return;
        loading = true;
        loadedAt = Date.now();
        const loadChannel = async (slug: string): Promise<void> => {
            try {
                const { text, newer } = await ask(API + slug, programmesIn);
                arrive(slug, programmesIn(text));
                const found = await newer;
                if (found !== undefined) arrive(slug, programmesIn(found));
            } catch {
                // Keeps what was shown before, if anything was
                if (!listings.get(slug)) arrive(slug, null);
            }
        };
        // All together: the browser itself holds a site to a few requests at a time
        await Promise.all([...cards.keys()].map(loadChannel));
        loading = false;
        const failed = [...listings.values()].filter(l => l === null).length;
        status.textContent = failed === cards.size ? 'The listings could not be fetched. Try again in a minute.' : '';
    }

    for (const control of [day, kind, sport]) {
        control.addEventListener('change', () => {
            render();
        });
    }
    for (const tab of tabs) {
        tab.addEventListener('click', () => {
            show(tab.dataset['section'] ?? 'channels');
        });
    }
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
        if (section === 'streaming') void loadReleases();
        // What failed, likely on the request limit, is tried again a minute later
        const failed = [...listings.values()].includes(null);
        if (failed || Date.now() - loadedAt > FRESH_MS) void load();
    }, 60_000);

    render();
    void load().then(() => {
        // For the Streaming tab, so that it is there when opened
        if (!savesData()) void loadReleases();
    });
}
