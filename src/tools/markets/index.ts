import { el, req } from '../../core/dom';
import {
    POPULAR_STOCKS,
    fetchCoins,
    fetchMarketOpen,
    fetchOverview,
    fetchRates,
    fetchStocks,
    searchStocks,
    type Asset,
    type Kind,
    type Money,
    type Overview
} from './data';
import './markets.css';
import template from './marketsView.html?raw';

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
    overview?: Overview;
    open?: boolean;
}

const STORAGE_KEY = 'everything_markets_v1';
/** Kept apart from the settings so that the key never ends up in a backup file. */
const API_KEY = 'everything_finnhub_key';
/** How old prices may get; the free services also limit how often they can be asked. */
const REFRESH_MS = 5 * 60_000;
const RATES_MS = 60 * 60_000;
const MAX_STOCKS = 25;
const SOURCES: Record<Kind, [string, string]> = {
    stock: ['Finnhub', 'https://finnhub.io'],
    crypto: ['CoinGecko', 'https://www.coingecko.com'],
    fx: ['Frankfurter (European Central Bank)', 'https://frankfurter.dev']
};

function readStorage(key: string): string {
    try {
        return localStorage.getItem(key) ?? '';
    } catch {
        return '';
    }
}

function writeStorage(key: string, value: string): void {
    try {
        if (value) localStorage.setItem(key, value);
        else localStorage.removeItem(key);
    } catch {
        // Storage unavailable: the choice lasts for this visit
    }
}

function loadSaved(): Saved {
    const saved: Saved = {
        tab: 'overview',
        money: 'SEK',
        stars: ['stock:NVDA', 'bitcoin', 'ethereum', 'USD', 'EUR'],
        stocks: { ...POPULAR_STOCKS }
    };
    try {
        const raw = JSON.parse(readStorage(STORAGE_KEY) || '{}') as Partial<Saved>;
        saved.tab = TABS.find(t => t === raw.tab) ?? saved.tab;
        if (raw.money === 'USD' || raw.money === 'EUR') saved.money = raw.money;
        if (Array.isArray(raw.stars)) saved.stars = raw.stars.filter(s => typeof s === 'string');
        if (raw.stocks) {
            saved.stocks = Object.fromEntries(Object.entries(raw.stocks).filter(([, name]) => typeof name === 'string'));
        }
    } catch {
        // Unreadable storage: start from the defaults
    }
    return saved;
}

const money = (value: number, currency: Money, compact = false): string =>
    new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency,
        ...(compact
            ? { notation: 'compact', maximumFractionDigits: 2 }
            : value >= 1000
              ? { maximumFractionDigits: 0 }
              : value >= 1
                ? { maximumFractionDigits: 2 }
                : { maximumSignificantDigits: 4 })
    }).format(value);

/** Arrow as well as colour, so up and down read without colour vision. */
const change = (value: number): HTMLElement =>
    el(
        'span',
        `mk-change ${value >= 0 ? 'is-up' : 'is-down'}`,
        `${value >= 0 ? '▲' : '▼'} ${Math.abs(value).toFixed(2)}%`
    );

function chart(series: number[], width: number, height: number): SVGSVGElement {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('mk-spark', (series.at(-1) ?? 0) >= (series[0] ?? 0) ? 'is-up' : 'is-down');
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

const stat = (label: string, ...value: Array<Node | string>): HTMLElement => {
    const box = el('div', 'mk-stat');
    const figure = el('strong');
    figure.append(...value);
    box.append(el('span', undefined, label), figure);
    return box;
};

const button = (className: string, text: string, onClick: () => void): HTMLButtonElement => {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
};

let isInitialized = false;

export function initMarkets(): void {
    const stage = document.getElementById('view-tool-markets');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const root: HTMLElement = stage;
    const saved = loadSaved();
    let apiKey = readStorage(API_KEY);
    const cache = new Map<string, Entry>();
    const pending = new Map<string, Promise<Entry>>();
    const failed = new Map<Kind, string>();
    let sort: Sort = 'rank';
    let ascending = true;
    let onlyStarred = false;
    let open = '';

    const rows = req('#mk-rows', root);
    const search = req<HTMLInputElement>('#mk-search', root);
    const status = req('#mk-status', root);
    const found = req('#mk-found', root);
    const keyForm = req<HTMLFormElement>('#mk-key-form', root);
    const keyInput = req<HTMLInputElement>('#mk-key', root);

    const persist = (): void => writeStorage(STORAGE_KEY, JSON.stringify(saved));

    /** What the current tab shows; stocks only once there is a key. */
    const kinds = (): Kind[] => {
        const wanted: Kind[] =
            saved.tab === 'overview' ? ['stock', 'crypto', 'fx'] : [saved.tab === 'stocks' ? 'stock' : saved.tab];
        return wanted.filter(kind => kind !== 'stock' || apiKey);
    };

    const entry = (kind: Kind): Entry | undefined => cache.get(`${kind}:${saved.money}`);

    const forgetStocks = (): void => {
        for (const id of [...cache.keys()]) if (id.startsWith('stock:')) cache.delete(id);
        failed.delete('stock');
    };

    // ---- loading ----

    /** The cached entry while it is fresh, otherwise one shared request for a new one. */
    function get(kind: Kind, currency: Money, force: boolean): Promise<Entry> {
        const id = `${kind}:${currency}`;
        const hit = cache.get(id);
        if (!force && hit && Date.now() - hit.at < (kind === 'fx' ? RATES_MS : REFRESH_MS)) return Promise.resolve(hit);
        const running = pending.get(id);
        if (running) return running;

        const request = (async (): Promise<Entry> => {
            let next: Entry;
            if (kind === 'fx') {
                next = { at: Date.now(), assets: await fetchRates(currency) };
            } else if (kind === 'crypto') {
                // The table matters more than the totals above it
                const [assets, overview] = await Promise.all([
                    fetchCoins(currency),
                    fetchOverview(currency).catch(() => undefined)
                ]);
                next = { at: Date.now(), assets, overview };
            } else {
                const usd =
                    currency === 'USD'
                        ? 1
                        : (await get('fx', currency, false)).assets.find(a => a.id === 'USD')?.price;
                if (!usd) throw new Error('no rate');
                const [assets, isOpen] = await Promise.all([
                    fetchStocks(saved.stocks, apiKey, usd),
                    fetchMarketOpen(apiKey).catch(() => undefined)
                ]);
                next = { at: Date.now(), assets, open: isOpen };
            }
            cache.set(id, next);
            return next;
        })().finally(() => pending.delete(id));

        pending.set(id, request);
        return request;
    }

    const problem = (kind: Kind, error: unknown): string => {
        const code = error instanceof Error ? error.message : '';
        if (kind === 'stock' && (code === '401' || code === '403')) return 'Finnhub did not accept the key.';
        const what = { stock: 'stock', crypto: 'crypto', fx: 'currency' }[kind];
        return `No new ${what} prices: the free service has a limit, so try again in a minute.`;
    };

    async function load(force = false): Promise<void> {
        const currency = saved.money;
        render();
        await Promise.all(
            kinds().map(async kind => {
                try {
                    await get(kind, currency, force);
                    failed.delete(kind);
                } catch (error) {
                    failed.set(kind, problem(kind, error));
                }
                render();
            })
        );
    }

    // ---- drawing ----

    function renderSummary(): void {
        const tab = saved.tab;
        const stocks = entry('stock');
        const crypto = entry('crypto');
        const all = [stocks, crypto, entry('fx')].flatMap(e => e?.assets ?? []);
        const find = (id: string): Asset | undefined => all.find(a => a.id === id);
        const boxes: HTMLElement[] = [];

        if (tab === 'overview' || tab === 'stocks') {
            if (stocks?.open !== undefined) boxes.push(stat('US stock market', stocks.open ? 'Open' : 'Closed'));
            for (const [id, label] of [
                ['stock:SPY', 'S&P 500'],
                ['stock:QQQ', 'Nasdaq 100']
            ]) {
                const a = find(id);
                if (a) boxes.push(stat(label, change(a.day)));
            }
        }
        if ((tab === 'overview' || tab === 'crypto') && crypto?.overview) {
            const { cap, capChange, btcShare } = crypto.overview;
            boxes.push(
                stat('Crypto market', `${money(cap, saved.money, true)} `, change(capChange)),
                stat('Bitcoin share', `${btcShare.toFixed(1)}%`)
            );
        }
        if (tab === 'overview') {
            const dollar = find(saved.money === 'USD' ? 'EUR' : 'USD');
            if (dollar)
                boxes.push(stat(`1 ${dollar.id}`, `${money(dollar.price, saved.money)} `, change(dollar.day)));
        }
        req('#mk-summary', root).replaceChildren(...boxes);
    }

    /** The largest moves of each kind, only on the overview. */
    function renderMovers(): void {
        const titles: Record<Kind, string> = { stock: 'Stocks', crypto: 'Crypto', fx: 'Currencies' };
        const columns = saved.tab === 'overview' ? kinds() : [];
        req('#mk-movers', root).replaceChildren(
            ...columns.flatMap(kind => {
                const assets = entry(kind)?.assets;
                if (!assets) return [];
                const column = el('div');
                column.append(el('h2', 'mk-heading', `${titles[kind]}: biggest moves`));
                for (const a of [...assets].sort((x, y) => Math.abs(y.day) - Math.abs(x.day)).slice(0, 4)) {
                    const line = el('div', 'mk-mover');
                    line.append(el('span', undefined, a.symbol), change(a.day));
                    column.append(line);
                }
                return [column];
            })
        );
    }

    function detail(a: Asset): HTMLTableRowElement {
        const row = el('tr', 'mk-detail');
        const cell = el('td');
        cell.colSpan = 7;
        const facts = el('div', 'mk-summary');
        const price = (label: string, v: number | undefined): HTMLElement[] =>
            v === undefined ? [] : [stat(label, money(v, saved.money))];
        // Outside dollars the week's crypto figures are converted at today's rate
        const about = a.kind === 'crypto' && saved.money !== 'USD' ? '≈ ' : '';
        const span = a.kind === 'fx' ? '30 days' : '7 days';
        const today = a.kind === 'stock' ? 'today' : '24h';
        facts.append(
            ...price(`High, ${today}`, a.high),
            ...price(`Low, ${today}`, a.low),
            ...price('Opened at', a.open),
            ...price('Previous close', a.previous),
            ...(a.volume === undefined ? [] : [stat('Traded, 24h', money(a.volume, saved.money, true))]),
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
                button('btn-text-link mk-remove', 'Remove from the stock list', () => {
                    delete saved.stocks[a.symbol];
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
            .filter(a => `${a.name} ${a.symbol}`.toLowerCase().includes(query));
        // Unsorted, the overview keeps stocks, crypto and currencies together
        if (overview && sort === 'rank') return shown;
        return shown.sort((a, b) => ((a[sort] ?? 0) - (b[sort] ?? 0)) * (ascending ? 1 : -1));
    }

    function render(): void {
        const tab = saved.tab;
        const overview = tab === 'overview';
        const needsKey = tab === 'stocks' && !apiKey;
        const toggle = (selector: string, on: boolean): void => {
            root.querySelectorAll<HTMLElement>(selector).forEach(n => (n.hidden = !on));
        };

        root.querySelectorAll<HTMLButtonElement>('#mk-tabs button').forEach(b =>
            b.classList.toggle('active', b.dataset['tab'] === tab)
        );
        root.querySelectorAll<HTMLButtonElement>('#mk-money button').forEach(b =>
            b.classList.toggle('active', b.dataset['money'] === saved.money)
        );
        keyForm.hidden = !(needsKey || (overview && !apiKey));
        toggle('#mk-controls, .mk-table, #mk-source', !needsKey);
        toggle('#mk-starred, #mk-search', !overview);
        toggle('#mk-watch-head', overview);
        toggle('#mk-forget', tab === 'stocks' && !!apiKey);
        req('#mk-day-head button', root).textContent = tab === 'crypto' ? '24h' : 'Day';
        req('#mk-period-head', root).textContent =
            tab === 'fx' ? '30 days' : tab === 'stocks' ? 'Since open' : '7 days';
        search.placeholder = tab === 'stocks' ? 'Search, or Enter to add' : 'Search';

        const links = kinds().flatMap((kind, i) => {
            const [name, href] = SOURCES[kind];
            return [
                i ? ', ' : 'Data from ',
                Object.assign(el('a', undefined, name), { href, target: '_blank', rel: 'noopener' })
            ];
        });
        req('#mk-source', root).replaceChildren(
            ...links,
            '. Refreshes about every 5 minutes; currencies change once per bank day.'
        );

        const loaded = kinds().flatMap(kind => entry(kind) ?? []);
        req('#mk-updated', root).textContent = loaded.length
            ? `Updated ${new Date(Math.min(...loaded.map(e => e.at))).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}`
            : '';
        const messages = kinds().flatMap(kind => failed.get(kind) ?? []);
        status.textContent = messages.join(' ') || (loaded.length < kinds().length ? 'Loading prices…' : '');
        status.hidden = !status.textContent;

        renderSummary();
        renderMovers();

        const shown = visibleAssets();
        rows.replaceChildren(
            ...shown.flatMap(a => {
                const row = el('tr', 'mk-row');
                row.dataset['id'] = a.id;
                const starred = saved.stars.includes(a.id);
                const star = el('button', 'mk-star', starred ? '★' : '☆');
                star.type = 'button';
                star.setAttribute('aria-pressed', String(starred));
                star.setAttribute('aria-label', `Watch ${a.name}`);
                const name = el('button', 'mk-asset');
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
                    cell(name, 'mk-name'),
                    cell(money(a.price, saved.money)),
                    cell(change(a.day)),
                    cell(change(a.period), 'mk-wide mk-period'),
                    cell(a.series.length ? chart(a.series, 120, 32) : '', 'mk-wide mk-chart'),
                    cell(a.cap === undefined ? '' : money(a.cap, saved.money, true), 'mk-wide mk-cap')
                );
                return open === a.id ? [row, detail(a)] : [row];
            })
        );
        // The longer period means something different per kind, so the mixed list leaves it out
        toggle('.mk-period', !overview);
        req('#mk-period-head', root).closest('th')!.hidden = overview;
        toggle('.mk-chart', tab !== 'stocks');
        toggle('.mk-cap', tab === 'crypto');

        if (loaded.length && !shown.length) {
            const nothing = overview || onlyStarred ? 'Nothing starred yet: press ☆ on a row.' : 'No match.';
            const empty = el('td', 'mk-status', nothing);
            empty.colSpan = 7;
            const row = el('tr');
            row.append(empty);
            rows.append(row);
        }
    }

    // ---- adding a stock ----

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
        void searchStocks(query, apiKey)
            .then(results => {
                found.replaceChildren(
                    ...(results.length
                        ? results.map(r =>
                              button('preset-chip-btn', `+ ${r.symbol} ${r.name}`, () => addStock(r.symbol, r.name))
                          )
                        : [el('span', 'mk-status', 'No US stock found.')])
                );
                found.hidden = false;
            })
            .catch((error: unknown) => {
                status.textContent = problem('stock', error);
                status.hidden = false;
            });
    });

    // ---- events ----

    keyForm.addEventListener('submit', e => {
        e.preventDefault();
        apiKey = keyInput.value.trim();
        writeStorage(API_KEY, apiKey);
        keyInput.value = '';
        forgetStocks();
        void load();
    });
    req('#mk-forget', root).addEventListener('click', () => {
        apiKey = '';
        writeStorage(API_KEY, '');
        forgetStocks();
        void load();
    });

    root.addEventListener('click', e => {
        if (!(e.target instanceof Element)) return;
        const target = e.target;
        const tabName = target.closest<HTMLElement>('[data-tab]')?.dataset['tab'];
        const tab = TABS.find(t => t === tabName);
        const currency = target.closest<HTMLElement>('[data-money]')?.dataset['money'] as Money | undefined;
        const column = target.closest<HTMLElement>('[data-sort]')?.dataset['sort'] as Sort | undefined;
        const row = target.closest<HTMLElement>('.mk-row');

        if (tab || currency) {
            if (tab) saved.tab = tab;
            if (currency) saved.money = currency;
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
            const onStar = !!target.closest('.mk-star');
            if (onStar) {
                saved.stars = saved.stars.includes(id) ? saved.stars.filter(s => s !== id) : [...saved.stars, id];
                persist();
            } else {
                open = open === id ? '' : id;
            }
            render();
            const again = `[data-id="${CSS.escape(id)}"] ${onStar ? '.mk-star' : '.mk-asset'}`;
            rows.querySelector<HTMLElement>(again)?.focus({ preventScroll: true });
        }
    });

    const starred = req('#mk-starred', root);
    starred.addEventListener('click', () => {
        onlyStarred = !onlyStarred;
        starred.classList.toggle('active', onlyStarred);
        starred.setAttribute('aria-pressed', String(onlyStarred));
        render();
    });
    search.addEventListener('input', () => {
        found.hidden = true;
        render();
    });
    req('#mk-refresh', root).addEventListener('click', () => void load(true));

    // Only while the page is on screen. Checked each minute; only prices past their age are fetched.
    window.setInterval(() => {
        if (document.visibilityState === 'visible' && root.offsetParent) void load();
    }, 60_000);

    void load();
}
