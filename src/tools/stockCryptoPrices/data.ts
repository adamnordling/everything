/**
 * Prices from CoinGecko (crypto) and Frankfurter (ECB daily rates), which need no key, and from
 * Finnhub (US stocks), which needs the visitor's own.
 */

import { readRecord, writeJson } from '../../core/storage';

/** A key of CURRENCIES. */
export type Money = string;

export type Kind = 'crypto' | 'fx' | 'stock';

export interface Asset {
    kind: Kind;
    id: string;
    rank: number;
    name: string;
    symbol: string;
    price: number;
    /** Percent over the last day (crypto: 24 hours; currencies: since the previous bank day). */
    day: number;
    /** Percent over the longer period shown by the chart (stocks have none, so since today's open). */
    period: number;
    series: number[];
    cap?: number | undefined;
    volume?: number | undefined;
    high?: number | undefined;
    low?: number | undefined;
    ath?: number | undefined;
    logo?: string | undefined;
    open?: number | undefined;
    previous?: number | undefined;
}

interface CoinRow {
    id: string;
    market_cap_rank: number | null;
    name: string;
    symbol: string;
    image?: string;
    current_price: number | null;
    market_cap: number | null;
    total_volume: number | null;
    high_24h: number | null;
    low_24h: number | null;
    ath: number | null;
    price_change_percentage_24h: number | null;
    price_change_percentage_7d_in_currency: number | null;
    sparkline_in_7d?: { price: number[] };
}

const COINGECKO = 'https://api.coingecko.com/api/v3';
const FRANKFURTER = 'https://api.frankfurter.dev/v1';

export const CURRENCIES: Record<string, string> = {
    SEK: 'Swedish krona',
    USD: 'US dollar',
    EUR: 'Euro',
    GBP: 'British pound',
    NOK: 'Norwegian krone',
    DKK: 'Danish krone',
    CHF: 'Swiss franc',
    JPY: 'Japanese yen',
    CNY: 'Chinese yuan',
    CAD: 'Canadian dollar',
    AUD: 'Australian dollar',
    PLN: 'Polish złoty',
    THB: 'Thai baht'
};

async function getJson<T>(url: string): Promise<T> {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as T;
}

export async function fetchCoins(money: Money): Promise<Asset[]> {
    const rows = await getJson<CoinRow[]>(
        `${COINGECKO}/coins/markets?vs_currency=${money.toLowerCase()}&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d`
    );
    return rows.map((r): Asset => {
        const week = r.sparkline_in_7d?.price ?? [];
        // The chart prices are always in dollars, so scale them to end at today's price
        const last = week.at(-1);
        const scale = money !== 'USD' && last && r.current_price ? r.current_price / last : 1;
        return {
            kind: 'crypto',
            id: r.id,
            rank: r.market_cap_rank ?? 0,
            name: r.name,
            symbol: r.symbol.toUpperCase(),
            logo: r.image,
            price: r.current_price ?? 0,
            day: r.price_change_percentage_24h ?? 0,
            period: r.price_change_percentage_7d_in_currency ?? 0,
            series: week.map(v => v * scale),
            cap: r.market_cap ?? undefined,
            volume: r.total_volume ?? undefined,
            high: r.high_24h ?? undefined,
            low: r.low_24h ?? undefined,
            ath: r.ath ?? undefined
        };
    });
}

const percent = (from: number, to: number): number => ((to - from) / from) * 100;

/** `series` is what one unit cost on each bank day, oldest first. */
function rateAsset(code: string, rank: number, series: number[]): Asset {
    const last = series.at(-1) ?? 0;
    return {
        kind: 'fx',
        id: code,
        rank,
        name: CURRENCIES[code] as string,
        symbol: code,
        price: last,
        day: percent(series.at(-2) ?? last, last),
        period: percent(series[0] ?? last, last),
        series
    };
}

/** What one unit of each currency costs in `money`, over roughly the last month of bank days. */
export async function fetchRates(money: Money): Promise<Asset[]> {
    const codes = Object.keys(CURRENCIES).filter(code => code !== money);
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const { rates } = await getJson<{ rates: Record<string, Record<string, number>> }>(
        `${FRANKFURTER}/${since}..?base=${money}&symbols=${codes.join(',')}`
    );
    const days = Object.keys(rates).sort();
    return codes.map((code, i) =>
        // The service says how much of `code` one `money` buys, so turn it around
        rateAsset(
            code,
            i + 1,
            days.map(day => 1 / ((rates[day] as Record<string, number>)[code] as number))
        )
    );
}

/** The same prices in another currency, from `rates` in the old one. Nothing without a rate for the new one. */
export function convert(assets: Asset[], rates: Asset[], from: Money, to: Money): Asset[] | undefined {
    const target = rates.find(rate => rate.id === to);
    if (!target?.price) return undefined;
    if (assets === rates) {
        const old = new Map(rates.map(rate => [rate.id, rate.series]));
        old.set(
            from,
            target.series.map(() => 1)
        );
        return Object.keys(CURRENCIES)
            .filter(code => code !== to)
            .map((code, i) =>
                rateAsset(
                    code,
                    i + 1,
                    (old.get(code) ?? []).map((value, day) => value / (target.series[day] ?? target.price))
                )
            );
    }
    const scaled = (value: number | undefined): number | undefined =>
        value === undefined ? undefined : value / target.price;
    return assets.map(a => ({
        ...a,
        price: a.price / target.price,
        series: a.series.map(value => value / target.price),
        cap: scaled(a.cap),
        volume: scaled(a.volume),
        high: scaled(a.high),
        low: scaled(a.low),
        ath: scaled(a.ath),
        open: scaled(a.open),
        previous: scaled(a.previous)
    }));
}

const FINNHUB = 'https://finnhub.io/api/v1';
/** Logos and company sizes hardly move, so they are asked for once a week. */
const PROFILE_KEY = 'everything:stock-crypto-prices:profiles:v1';
const PROFILE_MS = 7 * 86400000;

/** The list until the visitor adds or removes some. */
export const POPULAR_STOCKS: Record<string, string> = {
    NVDA: 'Nvidia',
    AAPL: 'Apple',
    MSFT: 'Microsoft',
    GOOGL: 'Alphabet',
    AMZN: 'Amazon',
    META: 'Meta',
    TSLA: 'Tesla',
    AVGO: 'Broadcom',
    AMD: 'AMD',
    NFLX: 'Netflix',
    ORCL: 'Oracle',
    JPM: 'JPMorgan',
    V: 'Visa',
    LLY: 'Eli Lilly',
    WMT: 'Walmart',
    COST: 'Costco',
    XOM: 'Exxon Mobil',
    KO: 'Coca-Cola',
    DIS: 'Disney',
    INTC: 'Intel'
};

type Profiles = Partial<Record<string, Profile>>;

interface Profile {
    at: number;
    logo?: string | undefined;
    /** Millions of dollars. */
    cap?: number | undefined;
}

const finnhub = <T>(path: string, key: string): Promise<T> =>
    getJson<T>(`${FINNHUB}/${path}&token=${encodeURIComponent(key)}`);

/** Fetches the logos and sizes that are missing or old. True when there is something new for `withProfiles`. */
export async function fetchProfiles(symbols: string[], key: string): Promise<boolean> {
    const profiles = readRecord(PROFILE_KEY) as Profiles;
    let fetched = 0;
    const stale = symbols.filter(symbol => !(Date.now() - (profiles[symbol]?.at ?? 0) < PROFILE_MS));
    // In small batches: all at once would pass the free limit of calls per second
    for (let i = 0; i < stale.length; i += 5) {
        await Promise.all(
            stale.slice(i, i + 5).map(async symbol => {
                try {
                    const p = await finnhub<{ logo?: string; marketCapitalization?: number }>(
                        `stock/profile2?symbol=${encodeURIComponent(symbol)}`,
                        key
                    );
                    profiles[symbol] = { at: Date.now(), logo: p.logo, cap: p.marketCapitalization };
                    fetched++;
                } catch {
                    // Shown without a logo or size for now, and asked for again next time
                }
            })
        );
    }
    if (fetched > 0) writeJson(PROFILE_KEY, profiles);
    return fetched > 0;
}

/** Adds the saved logos and sizes. `rate` is what one dollar costs in the money of the prices. */
export function withProfiles(assets: Asset[], rate: number): Asset[] {
    const profiles = readRecord(PROFILE_KEY) as Profiles;
    return assets.map(a => {
        const { logo, cap } = profiles[a.symbol] ?? {};
        return { ...a, logo, cap: cap ? cap * 1e6 * rate : undefined };
    });
}

/** `rate` is what one dollar costs in the chosen money; Finnhub answers in dollars. */
export async function fetchStocks(names: Record<string, string>, key: string, rate: Promise<number>): Promise<Asset[]> {
    const results = await Promise.allSettled(
        Object.entries(names).map(async ([symbol, name], i): Promise<Asset> => {
            const q = await finnhub<{ c: number; dp: number | null; h: number; l: number; o: number; pc: number }>(
                `quote?symbol=${encodeURIComponent(symbol)}`,
                key
            );
            // An unknown symbol is answered with zeroes rather than an error
            if (!q.c) throw new Error('unknown');
            const usd = await rate;
            return {
                kind: 'stock',
                id: `stock:${symbol}`,
                rank: i + 1,
                name,
                symbol,
                price: q.c * usd,
                day: q.dp ?? 0,
                period: q.o ? percent(q.o, q.c) : 0,
                series: [],
                high: q.h * usd,
                low: q.l * usd,
                open: q.o * usd,
                previous: q.pc * usd
            };
        })
    );
    const assets = results.flatMap(r => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find(r => r.status === 'rejected');
    if (!assets.length && failed) throw failed.reason;
    return withProfiles(assets, await rate);
}

export async function searchStocks(query: string, key: string): Promise<Array<{ symbol: string; name: string }>> {
    const { result } = await finnhub<{ result?: Array<{ symbol: string; description: string }> }>(
        `search?q=${encodeURIComponent(query)}`,
        key
    );
    // Dotted symbols are other exchanges, which the free key cannot price
    return (result ?? [])
        .filter(r => !r.symbol.includes('.'))
        .slice(0, 6)
        .map(r => ({ symbol: r.symbol, name: r.description }));
}

export async function fetchMarketOpen(key: string): Promise<boolean> {
    return (await finnhub<{ isOpen: boolean }>('stock/market-status?exchange=US', key)).isOpen;
}
