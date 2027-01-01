import { readRecord, readText, removeKey, writeJson, writeText } from '../../core/storage';
import { button, debounce, el, req, savesData } from '../../core/dom';
import { preloadImages } from '../../core/preloadImages';
import {
    CURRENCIES,
    POPULAR_STOCKS,
    convert,
    fetchCoins,
    fetchMarketOpen,
    fetchProfiles,
    fetchRates,
    fetchStocks,
    searchStocks,
    withProfiles,
    type Asset,
    type Kind,
    type Money
} from './data';
import { renderHeatmap } from './heatmap';
import './stockCryptoPrices.css';
import template from './stockCryptoPricesView.html?raw';

const TABS = ['overview', 'stocks', 'crypto', 'fx'] as const;
type Tab = (typeof TABS)[number];
type Sort = 'rank' | 'price' | 'day' | 'period' | 'cap';

interface Saved {
    tab: Tab;
    money: Money;
    stars: string[];
    /** Symbol to company name. */
    stocks: Record<string, string>;
}

interface Entry {
    at: number;
    assets: Asset[];
    /** Whether the US stock market is trading. */
    open?: boolean | undefined;
    /** When the prices were fetched, if `at` is only when the market was last seen closed. */
    pricedAt?: number;
    /** Converted from another currency to have something to show: to be fetched as soon as possible. */
    isRough?: boolean;
}

const STORAGE_KEY = 'everything:stock-crypto-prices:v1';
/** Kept apart from the settings so that the key never ends up in a backup file. */
const API_KEY = 'everything:stock-crypto-prices:finnhub-key:v1';
/** The last prices, so a new visit has something to draw while it fetches. */
const SNAPSHOT_KEY = 'everything:stock-crypto-prices:snapshot:v1';
const SNAPSHOT_MS = 7 * 24 * 60 * 60_000;
/** How old prices may get; the free services also limit how often they can be asked. */
const REFRESH_MS = 5 * 60_000;
const RATES_MS = 60 * 60_000;
/** Prices stand still while the market is closed. */
const CLOSED_MS = 60 * 60_000;
const MAX_STOCKS = 24;
const SOURCES: Record<Kind, [string, string]> = {
    stock: ['Finnhub', 'https://finnhub.io'],
    crypto: ['CoinGecko', 'https://www.coingecko.com'],
    fx: ['Frankfurter (European Central Bank)', 'https://frankfurter.dev']
};

function loadSnapshot(): Array<[string, Entry]> {
    return Object.entries(readRecord(SNAPSHOT_KEY) as Record<string, Partial<Entry> | null>).flatMap(([id, hit]) => {
        const assets: unknown = hit?.assets;
        const usable =
            Date.now() - (hit?.at ?? 0) < SNAPSHOT_MS &&
            Array.isArray(assets) &&
            (assets as Array<Partial<Asset> | null>).every(
                a => typeof a?.symbol === 'string' && typeof a.price === 'number' && Array.isArray(a.series)
            );
        return usable ? [[id, hit as Entry] as [string, Entry]] : [];
    });
}

/** Only the chosen currency, with the charts' figures shortened, to stay small. */
function saveSnapshot(cache: Map<string, Entry>, wanted: Money): void {
    const kept = [...cache]
        .filter(([id]) => id.endsWith(`:${wanted}`))
        .map(([id, hit]) => [
            id,
            { ...hit, assets: hit.assets.map(a => ({ ...a, series: a.series.map(v => Number(v.toPrecision(7))) })) }
        ]);
    writeJson(SNAPSHOT_KEY, Object.fromEntries(kept));
}

function loadSaved(): Saved {
    const saved: Saved = {
        tab: 'overview',
        money: 'SEK',
        stars: ['stock:NVDA', 'bitcoin', 'ethereum', 'USD', 'EUR'],
        stocks: { ...POPULAR_STOCKS }
    };
    const raw = readRecord(STORAGE_KEY) as Partial<Saved>;
    saved.tab = TABS.find(t => t === raw.tab) ?? saved.tab;
    if (raw.money && raw.money in CURRENCIES) saved.money = raw.money;
    if (Array.isArray(raw.stars)) saved.stars = raw.stars.filter(s => typeof s === 'string');
    if (raw.stocks) {
        saved.stocks = Object.fromEntries(Object.entries(raw.stocks).filter(([, name]) => typeof name === 'string'));
    }
    return saved;
}

const SHAPES = {
    compact: { notation: 'compact', maximumFractionDigits: 2 },
    large: { maximumFractionDigits: 0 },
    normal: { maximumFractionDigits: 2 },
    small: { maximumSignificantDigits: 4 }
} as const;

/** Building a formatter is slow and the table needs hundreds of prices, so each kind is built once. */
const formatters = new Map<string, Intl.NumberFormat>();

const money = (value: number, currency: Money, compact = false): string => {
    const shape = compact ? 'compact' : value >= 1000 ? 'large' : value >= 1 ? 'normal' : 'small';
    const id = `${currency}:${shape}`;
    let formatter = formatters.get(id);
    if (!formatter) {
        formatter = new Intl.NumberFormat('en-GB', { style: 'currency', currency, ...SHAPES[shape] });
        formatters.set(id, formatter);
    }
    return formatter.format(value);
};

/** The time, and the date too unless it was today. */
function updatedText(at: number): string {
    const when = new Date(at);
    const time = when.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
    if (when.toDateString() === new Date().toDateString()) return time;
    return `${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${time}`;
}

/** Arrow as well as colour, so up and down read without colour vision. */
const change = (value: number): HTMLElement =>
    el(
        'span',
        `scp-change ${value >= 0 ? 'is-up' : 'is-down'}`,
        `${value >= 0 ? '▲' : '▼'} ${Math.abs(value).toFixed(2)}%`
    );

function chart(series: number[], width: number, height: number): SVGSVGElement {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('scp-spark', (series.at(-1) ?? 0) >= (series[0] ?? 0) ? 'is-up' : 'is-down');
    if (series.length < 2) return svg;
    const min = Math.min(...series);
    const span = Math.max(...series) - min || 1;
    const line = document.createElementNS(ns, 'polyline');
    line.setAttribute(
        'points',
        series
            .map((v, i) => `${(i / (series.length - 1)) * width},${height - 2 - ((v - min) / span) * (height - 4)}`)
            .join(' ')
    );
    svg.append(line);
    return svg;
}

/** The small charts in the table, kept because rows are redrawn far more often than prices change. */
const sparks = new WeakMap<Asset, SVGSVGElement>();

function spark(asset: Asset): SVGSVGElement {
    let svg = sparks.get(asset);
    if (!svg) {
        svg = chart(asset.series, 120, 32);
        sparks.set(asset, svg);
    }
    return svg;
}

const stat = (label: string, ...value: Array<Node | string>): HTMLElement => {
    const box = el('div', 'scp-stat');
    const figure = el('strong');
    figure.append(...value);
    box.append(el('span', undefined, label), figure);
    return box;
};

/** More than the maps have room for; both lists start with the largest. */
const MAP_LOGOS = 40;

const preloadLogos = (assets: readonly Asset[]): void => {
    preloadImages(
        assets.slice(0, MAP_LOGOS).flatMap(a => a.logo ?? []),
        'first',
        'stock-crypto-prices'
    );
};

export function initStockCryptoPrices(root: HTMLElement): void {
    root.innerHTML = template;

    const saved = loadSaved();
    let apiKey = readText(API_KEY) ?? '';
    const cache = new Map<string, Entry>(loadSnapshot().filter(([id]) => apiKey || !id.startsWith('stock:')));
    const pending = new Map<string, Promise<Entry>>();
    const failed = new Map<Kind, string>();
    /** Goes up when the stock list or the key changes: answers asked for before that no longer apply. */
    let stockVersion = 0;
    let sort: Sort = 'rank';
    let ascending = true;
    let onlyStarred = false;
    let open = '';

    const rows = req('#scp-rows', root);
    const search = req<HTMLInputElement>('#scp-search', root);
    const status = req('#scp-status', root);
    const found = req('#scp-found', root);
    const keyForm = req<HTMLFormElement>('#scp-key-form', root);

    const currency = req<HTMLSelectElement>('#scp-money', root);
    currency.replaceChildren(
        ...Object.entries(CURRENCIES).map(([code, name]) => new Option(`${code} · ${name}`, code))
    );
    currency.value = saved.money;

    const persist = (): void => {
        writeJson(STORAGE_KEY, saved);
    };

    /** What the current tab shows; stocks only once there is a key. */
    const kinds = (): Kind[] => {
        const wanted: Kind[] =
            saved.tab === 'overview' ? ['stock', 'crypto', 'fx'] : [saved.tab === 'stocks' ? 'stock' : saved.tab];
        return wanted.filter(kind => kind !== 'stock' || apiKey);
    };

    const entry = (kind: Kind): Entry | undefined => cache.get(`${kind}:${saved.money}`);

    const forgetStocks = (): void => {
        stockVersion++;
        for (const id of [...cache.keys()]) if (id.startsWith('stock:')) cache.delete(id);
        for (const id of [...pending.keys()]) if (id.startsWith('stock:')) pending.delete(id);
        failed.delete('stock');
        saveSnapshot(cache, saved.money);
    };

    // ---- loading ----

    async function dollarIn(wanted: Money): Promise<number> {
        if (wanted === 'USD') return 1;
        const usd = (await get('fx', wanted, false)).assets.find(a => a.id === 'USD')?.price;
        if (!usd) throw new Error('no rate');
        return usd;
    }

    /** Logos and company sizes come after the prices, which do not wait for them. */
    async function addProfiles(id: string, assets: Asset[], rate: number, version: number): Promise<void> {
        const symbols = assets.map(a => a.symbol);
        const isNew = await fetchProfiles(symbols, apiKey);
        const hit = cache.get(id);
        if (!isNew || !hit || version !== stockVersion) return;
        const complete = withProfiles(hit.assets, rate);
        cache.set(id, { ...hit, assets: complete });
        preloadLogos(complete);
        saveSnapshot(cache, saved.money);
        if (id.endsWith(`:${saved.money}`)) render();
    }

    /** Has the prices at hand stand in for those of a newly chosen currency. */
    function convertAll(from: Money, to: Money): void {
        const rates = cache.get(`fx:${from}`)?.assets;
        if (!rates) return;
        for (const kind of ['stock', 'crypto', 'fx'] as const) {
            const hit = cache.get(`${kind}:${from}`);
            if (!hit || cache.has(`${kind}:${to}`)) continue;
            const assets = convert(hit.assets, rates, from, to);
            // Stocks are priced in dollars and converted anyway; only crypto has prices of its own in each currency
            if (assets) cache.set(`${kind}:${to}`, { ...hit, assets, isRough: kind === 'crypto' });
        }
    }

    /** The cached entry while it is fresh, otherwise one shared request for a new one. */
    function get(kind: Kind, wanted: Money, force: boolean): Promise<Entry> {
        const id = `${kind}:${wanted}`;
        const hit = cache.get(id);
        const isFresh = hit && !hit.isRough && Date.now() - hit.at < (kind === 'fx' ? RATES_MS : REFRESH_MS);
        if (!force && isFresh) return Promise.resolve(hit);
        const running = pending.get(id);
        if (running) return running;

        const version = stockVersion;
        const request: Promise<Entry> = (async (): Promise<Entry> => {
            let next: Entry;
            if (kind === 'fx') {
                next = { at: Date.now(), assets: await fetchRates(wanted) };
            } else if (kind === 'crypto') {
                next = { at: Date.now(), assets: await fetchCoins(wanted) };
            } else if (
                !force &&
                hit?.open === false &&
                Date.now() - (hit.pricedAt ?? hit.at) < CLOSED_MS &&
                (await fetchMarketOpen(apiKey).catch(() => undefined)) === false
            ) {
                // One question instead of one for each stock
                next = { ...hit, at: Date.now(), pricedAt: hit.pricedAt ?? hit.at };
            } else {
                const rate = dollarIn(wanted);
                // Reported by fetchStocks, unless something else fails there first
                rate.catch(() => undefined);
                const [assets, isOpen] = await Promise.all([
                    fetchStocks(saved.stocks, apiKey, rate),
                    fetchMarketOpen(apiKey).catch(() => undefined)
                ]);
                next = { at: Date.now(), assets, open: isOpen };
                void addProfiles(id, assets, await rate, version);
            }
            if (kind === 'stock' && version !== stockVersion) return next;
            cache.set(id, next);
            saveSnapshot(cache, saved.money);
            return next;
        })().finally(() => {
            if (pending.get(id) === request) pending.delete(id);
        });

        pending.set(id, request);
        return request;
    }

    const problem = (kind: Kind, error: unknown): string => {
        const code = error instanceof Error ? error.message : '';
        if (kind === 'stock' && (code === '401' || code === '403')) {
            return 'Finnhub did not accept the key: remove it and paste it again.';
        }
        const what = { stock: 'stock', crypto: 'crypto', fx: 'currency' }[kind];
        return `No new ${what} prices: the free service has a limit, so try again in a minute.`;
    };

    /** Draws at once unless `quiet`, then again for each kind whose prices or message changed. */
    async function load(force = false, quiet = false): Promise<void> {
        const wanted = saved.money;
        const version = stockVersion;
        if (!quiet) render();
        await Promise.all(
            kinds().map(async kind => {
                const id = `${kind}:${wanted}`;
                const [prices, message] = [cache.get(id), failed.get(kind)];
                let next: string | undefined;
                try {
                    await get(kind, wanted, force);
                } catch (error) {
                    next = problem(kind, error);
                }
                if (kind === 'stock' && version !== stockVersion) return;
                if (next) failed.set(kind, next);
                else failed.delete(kind);
                if (cache.get(id) !== prices || next !== message) render();
            })
        );
    }

    // ---- drawing ----

    function renderSummary(): void {
        const tab = saved.tab;
        const stocks = entry('stock');
        const rates = entry('fx')?.assets ?? [];
        const boxes: HTMLElement[] = [];
        if ((tab === 'overview' || tab === 'stocks') && stocks?.open !== undefined) {
            boxes.push(stat('US stock market', stocks.open ? 'Open' : 'Closed'));
            boxes.at(-1)?.classList.add('scp-market-stat');
        }
        // Narrow screens show the same figure beside the currency choice instead
        req('#scp-market', root).replaceChildren(...boxes.map(box => box.cloneNode(true) as HTMLElement));
        // The dollar and euro sit beside the currency choice, on the overview only
        const quotes = tab === 'overview' ? rates.filter(a => a.id === 'USD' || a.id === 'EUR') : [];
        req('#scp-rates', root).replaceChildren(
            ...quotes.map(rate => {
                const quote = el('span', 'scp-rate', `1 ${rate.id} `);
                quote.append(el('strong', undefined, money(rate.price, saved.money)), ' ', change(rate.day));
                return quote;
            })
        );
        if (tab !== 'overview') {
            // The best and worst of the list shown below
            const ordered = [...(entry(kinds()[0] as Kind)?.assets ?? [])].sort((a, b) => b.day - a.day);
            if (ordered.length) {
                const worst = ordered[ordered.length - 1] as Asset;
                boxes.push(
                    stat('Best today', `${(ordered[0] as Asset).symbol} `, change((ordered[0] as Asset).day)),
                    stat('Worst today', `${worst.symbol} `, change(worst.day))
                );
            }
        }
        req('#scp-summary', root).replaceChildren(...boxes);
    }

    /** Winners, losers and currencies side by side, only on the overview. */
    function renderMovers(): void {
        const into = req('#scp-movers', root);
        if (saved.tab !== 'overview') {
            into.replaceChildren();
            return;
        }
        const largest = (kind: Kind): Asset[] =>
            [...(entry(kind)?.assets ?? [])].sort((a, b) => Math.abs(b.day) - Math.abs(a.day)).slice(0, 5);
        const coins = [...(entry('crypto')?.assets ?? [])].sort((a, b) => b.day - a.day);
        const columns: Array<[string, Asset[]]> = [
            ['Stocks: biggest moves', largest('stock')],
            ['Crypto: up the most', coins.filter(a => a.day > 0).slice(0, 5)],
            [
                'Crypto: down the most',
                coins
                    .filter(a => a.day < 0)
                    .slice(-5)
                    .reverse()
            ],
            ['Currencies: biggest moves', largest('fx')]
        ];
        into.replaceChildren(
            ...columns.flatMap(([title, assets]) => {
                if (!assets.length) return [];
                const column = el('div');
                column.append(el('h2', 'scp-heading', title));
                for (const a of assets) {
                    const line = el('div', 'scp-mover');
                    line.append(el('span', undefined, a.symbol), change(a.day));
                    column.append(line);
                }
                return [column];
            })
        );
    }

    function detail(a: Asset): HTMLTableRowElement {
        const row = el('tr', 'scp-detail');
        const cell = el('td');
        cell.colSpan = 7;
        const facts = el('div', 'scp-summary');
        const price = (label: string, v: number | undefined, compact = false): HTMLElement[] =>
            v === undefined ? [] : [stat(label, money(v, saved.money, compact))];
        // Outside dollars the week's crypto figures are converted at today's rate
        const about = a.kind === 'crypto' && saved.money !== 'USD' ? '≈ ' : '';
        const span = a.kind === 'fx' ? '30 days' : '7 days';
        const today = a.kind === 'stock' ? 'today' : '24h';
        facts.append(
            ...price(`High, ${today}`, a.high),
            ...price(`Low, ${today}`, a.low),
            ...price('Opened at', a.open),
            ...price('Previous close', a.previous),
            ...price('Market value', a.cap, true),
            ...price('Traded, 24h', a.volume, true),
            ...price('All-time high', a.ath),
            ...(a.ath ? [stat('From that high', change(((a.price - a.ath) / a.ath) * 100))] : []),
            ...(a.series.length
                ? [
                      ...price(`${about}Highest, ${span}`, Math.max(...a.series)),
                      ...price(`${about}Lowest, ${span}`, Math.min(...a.series))
                  ]
                : [])
        );
        if (a.series.length) cell.append(chart(a.series, 600, 140));
        cell.append(facts);
        if (a.kind === 'stock') {
            cell.append(
                button('Remove from the stock list', 'btn-text-link scp-remove', () => {
                    saved.stocks = Object.fromEntries(Object.entries(saved.stocks).filter(([s]) => s !== a.symbol));
                    saved.stars = saved.stars.filter(s => s !== a.id);
                    persist();
                    forgetStocks();
                    void load();
                })
            );
        }
        row.append(cell);
        return row;
    }

    /** Rows for the current tab: the overview lists everything starred, the others one kind. */
    function visibleAssets(): Asset[] {
        const overview = saved.tab === 'overview';
        const query = search.value.trim().toLowerCase();
        const shown = kinds()
            .flatMap(kind => entry(kind)?.assets ?? [])
            .filter(a => !(overview || onlyStarred) || saved.stars.includes(a.id))
            .filter(a => overview || `${a.name} ${a.symbol}`.toLowerCase().includes(query));
        // Unsorted, the overview keeps stocks, crypto and currencies together
        if (overview && sort === 'rank') return shown;
        return shown.sort((a, b) => ((a[sort] ?? 0) - (b[sort] ?? 0)) * (ascending ? 1 : -1));
    }

    /** A click on a tile opens that row on its own tab. */
    const openOn = (tab: Tab, id: string): void => {
        saved.tab = tab;
        open = id;
        persist();
        void load();
        rows.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
    };

    function renderMaps(): void {
        const price = (value: number): string => money(value, saved.money);
        for (const [kind, tab, block, map] of [
            ['stock', 'stocks', '#scp-stock-block', '#scp-stock-map'],
            ['crypto', 'crypto', '#scp-map-block', '#scp-map']
        ] as const) {
            const assets = saved.tab === 'overview' && kinds().includes(kind) ? entry(kind)?.assets : undefined;
            // A map needs its size, so it is shown before it is drawn
            req(block, root).hidden = !assets;
            if (assets)
                renderHeatmap(req(map, root), assets, price, id => {
                    openOn(tab, id);
                });
        }
    }

    function render(): void {
        const tab = saved.tab;
        const overview = tab === 'overview';
        const needsKey = tab === 'stocks' && !apiKey;
        const toggle = (selector: string, on: boolean): void => {
            root.querySelectorAll<HTMLElement>(selector).forEach(n => (n.hidden = !on));
        };

        root.querySelectorAll<HTMLButtonElement>('#scp-tabs button').forEach(b =>
            b.classList.toggle('active', b.dataset['tab'] === tab)
        );
        keyForm.hidden = !!apiKey || !(overview || tab === 'stocks');
        toggle('#scp-controls, .scp-table, #scp-source', !needsKey);
        toggle('#scp-starred, #scp-search', !overview);
        toggle('#scp-watch-head', overview);
        toggle('#scp-forget', !!apiKey && (overview || tab === 'stocks'));
        search.placeholder = tab === 'stocks' ? 'Search, or Enter to add' : 'Search';

        req('#scp-day-head button', root).textContent = tab === 'crypto' ? '24h' : 'Day';
        req('#scp-period-head', root).textContent =
            tab === 'fx' ? '30 days' : tab === 'stocks' ? 'Since open' : '7 days';

        req('#scp-source', root).replaceChildren(
            ...kinds().flatMap((kind, i) => {
                const [name, href] = SOURCES[kind];
                return [
                    i ? ', ' : 'Data from ',
                    Object.assign(el('a', undefined, name), { href, target: '_blank', rel: 'noopener' })
                ];
            }),
            '. Refreshes about every 5 minutes; currencies change once per bank day.'
        );

        const loaded = kinds().flatMap(kind => entry(kind) ?? []);
        req('#scp-updated', root).textContent = loaded.length
            ? `Updated ${updatedText(Math.min(...loaded.map(e => e.at)))}`
            : '';
        const messages = kinds().flatMap(kind => failed.get(kind) ?? []);
        status.textContent = messages.join(' ') || (loaded.length < kinds().length ? 'Loading prices…' : '');
        status.hidden = !status.textContent;

        renderSummary();
        renderMovers();
        renderMaps();

        const shown = visibleAssets();
        rows.replaceChildren(
            ...shown.flatMap(a => {
                const row = el('tr', 'scp-row');
                row.dataset['id'] = a.id;
                const starred = saved.stars.includes(a.id);
                const star = el('button', 'scp-star', starred ? '★' : '☆');
                star.type = 'button';
                star.setAttribute('aria-pressed', String(starred));
                star.setAttribute('aria-label', `Watch ${a.name}`);
                const name = el('button', 'scp-asset');
                name.type = 'button';
                name.setAttribute('aria-expanded', String(open === a.id));
                name.append(el('strong', undefined, a.symbol), el('span', undefined, a.name));

                const cell = (content: Node | string, className?: string): HTMLTableCellElement => {
                    const td = el('td', className);
                    td.append(content);
                    return td;
                };
                row.append(
                    cell(star),
                    cell(name, 'scp-name'),
                    cell(money(a.price, saved.money)),
                    cell(change(a.day)),
                    cell(change(a.period), 'scp-wide scp-period'),
                    cell(a.series.length ? spark(a) : '', 'scp-wide scp-chart'),
                    cell(a.cap === undefined ? '' : money(a.cap, saved.money, true), 'scp-wide scp-cap')
                );
                return open === a.id ? [row, detail(a)] : [row];
            })
        );
        // The longer period means something different per kind, so the mixed list leaves it out
        toggle('.scp-period', !overview);
        // The free stock key has no price history, so there is nothing to draw
        toggle('.scp-chart', tab !== 'stocks');
        toggle('.scp-cap', tab === 'crypto' || tab === 'stocks');

        if (loaded.length && !shown.length) {
            const nothing = overview || onlyStarred ? 'Nothing starred yet: press ☆ on a row.' : 'No match.';
            const empty = el('td', 'scp-status', nothing);
            empty.colSpan = 7;
            const row = el('tr');
            row.append(empty);
            rows.append(row);
        }
    }

    // ---- stocks: adding and the key ----

    function addStock(symbol: string, name: string): void {
        found.hidden = true;
        search.value = '';
        if (!(symbol in saved.stocks) && Object.keys(saved.stocks).length >= MAX_STOCKS) {
            status.textContent = `The list holds ${MAX_STOCKS} stocks: remove one first.`;
            status.hidden = false;
            return;
        }
        saved.stocks[symbol] = name;
        if (!saved.stars.includes(`stock:${symbol}`)) saved.stars.push(`stock:${symbol}`);
        persist();
        forgetStocks();
        void load();
    }

    search.addEventListener('keydown', e => {
        const query = search.value.trim();
        if (e.key !== 'Enter' || saved.tab !== 'stocks' || !query) return;
        // The search may have been edited, or a stock added, before the answer arrives
        const outdated = (): boolean => saved.tab !== 'stocks' || search.value.trim() !== query;
        void searchStocks(query, apiKey)
            .then(results => {
                if (outdated()) return;
                found.replaceChildren(
                    ...(results.length
                        ? results.map(r =>
                              button(`+ ${r.symbol} ${r.name}`, 'preset-chip-btn', () => {
                                  addStock(r.symbol, r.name);
                              })
                          )
                        : [el('span', 'scp-status', 'No US stock found.')])
                );
                found.hidden = false;
            })
            .catch((error: unknown) => {
                if (outdated()) return;
                status.textContent = problem('stock', error);
                status.hidden = false;
            });
    });

    const setKey = (value: string): void => {
        apiKey = value;
        if (value) writeText(API_KEY, value);
        else removeKey(API_KEY);
        forgetStocks();
        void load();
    };
    keyForm.addEventListener('submit', e => {
        e.preventDefault();
        const input = req<HTMLInputElement>('#scp-key', keyForm);
        setKey(input.value.trim());
        input.value = '';
    });
    req('#scp-forget', root).addEventListener('click', () => {
        setKey('');
    });

    // ---- other events ----

    root.addEventListener('click', e => {
        if (!(e.target instanceof Element)) return;
        const target = e.target;
        const tabName = target.closest<HTMLElement>('[data-tab]')?.dataset['tab'];
        const tab = TABS.find(t => t === tabName);
        const column = target.closest<HTMLElement>('[data-sort]')?.dataset['sort'] as Sort | undefined;
        const row = target.closest<HTMLElement>('.scp-row');

        if (tab) {
            saved.tab = tab;
            open = '';
            sort = 'rank';
            ascending = true;
            search.value = '';
            found.hidden = true;
            persist();
            void load();
        } else if (column) {
            // Names start A to Z by rank; figures start with the largest
            ascending = sort === column ? !ascending : column === 'rank';
            sort = column;
            render();
        } else if (row) {
            const id = row.dataset['id'] ?? '';
            const onStar = !!target.closest('.scp-star');
            if (onStar) {
                saved.stars = saved.stars.includes(id) ? saved.stars.filter(s => s !== id) : [...saved.stars, id];
                persist();
            } else {
                open = open === id ? '' : id;
            }
            render();
            const again = `[data-id="${CSS.escape(id)}"] ${onStar ? '.scp-star' : '.scp-asset'}`;
            rows.querySelector<HTMLElement>(again)?.focus({ preventScroll: true });
        }
    });

    currency.addEventListener('change', () => {
        convertAll(saved.money, currency.value);
        saved.money = currency.value;
        persist();
        void load();
    });
    const starred = req('#scp-starred', root);
    starred.addEventListener('click', () => {
        onlyStarred = !onlyStarred;
        starred.classList.toggle('active', onlyStarred);
        starred.setAttribute('aria-pressed', String(onlyStarred));
        render();
    });
    const renderSoon = debounce(render, 120);
    search.addEventListener('input', () => {
        found.hidden = true;
        renderSoon();
    });
    req('#scp-refresh', root).addEventListener('click', () => void load(true));
    // The maps are laid out for their size: redraw when that changes, or when the tool is shown again
    let mapSize = '';
    new ResizeObserver(entries => {
        const map = entries[0] as ResizeObserverEntry;
        const size = `${map.contentRect.width}x${map.contentRect.height}`;
        if (size !== mapSize && map.contentRect.width) render();
        mapSize = size;
    }).observe(req('#scp-map', root));

    // Only while the page is on screen. Checked each minute; only prices past their age are fetched.
    window.setInterval(() => {
        if (document.visibilityState === 'visible' && root.offsetParent) void load(false, true);
    }, 60_000);

    void load().then(() => {
        if (savesData()) return;
        // For the other tabs, so that they are there when opened. One that fails is asked for again then
        for (const kind of ['stock', 'crypto', 'fx'] as const) {
            if (kind === 'stock' && !apiKey) continue;
            void get(kind, saved.money, false)
                .then(({ assets }) => {
                    preloadLogos(assets);
                })
                .catch(() => undefined);
        }
    });
}
