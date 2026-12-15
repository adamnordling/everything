/** Skatteverket's open data: municipal tax rates and the monthly tax tables employers deduct by. */

const BASE = 'https://skatteverket.entryscape.net/rowstore/dataset';
const RATES = `${BASE}/c67b320b-ffee-4876-b073-dd9236cd2a99`;
const TABLES = `${BASE}/88320397-5c32-4c16-ae79-d36d95b17b95`;
/** The most rows the service hands out at once. */
const PAGE = 500;
/** Rates are set once a year, so answers are kept for a week. */
const STORE = 'everything-tax-v1';
const KEEP_MS = 7 * 86_400_000;
const SAVED = 'x-saved';

export interface Parish {
    name: string;
    /** Total rate in percent, without the church fee. */
    base: number;
    /** Total rate in percent for a member of the Church of Sweden. */
    withChurch: number;
}

/** Municipality name to its parishes. */
export type Municipalities = Map<string, Parish[]>;

interface Row {
    [column: string]: string;
}

interface Answer {
    resultCount: number;
    results: Row[];
}

async function openStore(): Promise<Cache | undefined> {
    try {
        return await caches.open(STORE);
    } catch {
        // No storage, as in some private windows: everything is fetched anew
        return undefined;
    }
}

async function getAnswer(url: string): Promise<Answer> {
    const store = await openStore();
    const hit = await store?.match(url);
    if (hit && Date.now() - Number(hit.headers.get(SAVED)) < KEEP_MS) return (await hit.json()) as Answer;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(String(res.status));
    const answer = (await res.json()) as Answer;
    // Empty means not published yet, which must be asked again
    if (answer.results.length) {
        const copy = new Response(JSON.stringify(answer), { headers: { [SAVED]: String(Date.now()) } });
        await store?.put(url, copy).catch(() => undefined);
    }
    return answer;
}

async function allRows(url: string, filter: Record<string, string>): Promise<Row[]> {
    const query = new URLSearchParams({ ...filter, _limit: String(PAGE) });
    const page = (offset: number): Promise<Answer> => getAnswer(`${url}?${query.toString()}&_offset=${offset}`);
    const first = await page(0);
    const offsets = [];
    for (let offset = PAGE; offset < first.resultCount; offset += PAGE) offsets.push(offset);
    const rest = await Promise.all(offsets.map(page));
    return [first, ...rest].flatMap(p => p.results);
}

const titleCase = (text: string): string =>
    text.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase());

export async function fetchMunicipalities(year: number): Promise<Municipalities> {
    const rows = await allRows(RATES, { år: String(year) });
    const found: Municipalities = new Map();
    for (const row of rows) {
        const name = titleCase(row['kommun'] as string);
        const parishes = found.get(name) ?? [];
        parishes.push({
            name: titleCase(row['församling'] as string),
            base: Number(row['summa, exkl. kyrkoavgift']),
            withChurch: Number(row['summa, inkl. kyrkoavgift'])
        });
        found.set(name, parishes);
    }
    return new Map([...found].sort(([a], [b]) => a.localeCompare(b, 'sv')));
}

export interface TaxRow {
    from: number;
    /** Infinity for the last row. */
    to: number;
    /** Whether the columns are percentages of the salary rather than kronor. */
    percent: boolean;
    /** Salary, under 66 at the start of the year. */
    under66: number;
    /** Salary, 66 or older. */
    over66: number;
}

/** Empty when Skatteverket has not published that year's table yet. */
export async function fetchTaxTable(year: number, table: number): Promise<TaxRow[]> {
    const rows = await allRows(TABLES, { år: String(year), tabellnr: String(table) });
    return rows.map(row => ({
        from: Number(row['inkomst fr.o.m.']),
        to: row['inkomst t.o.m.'] ? Number(row['inkomst t.o.m.']) : Infinity,
        percent: (row['antal dgr'] as string).endsWith('%'),
        under66: Number(row['kolumn 1']),
        over66: Number(row['kolumn 3'])
    }));
}

/** Tax withheld from one month's gross salary, or null when the table does not cover it. */
export function monthlyTax(table: TaxRow[], gross: number, over66: boolean): number | null {
    if (gross < 1) return 0;
    const row = table.find(r => gross >= r.from && gross <= r.to);
    if (!row) return null;
    const value = over66 ? row.over66 : row.under66;
    return row.percent ? Math.round((gross * value) / 100) : value;
}
