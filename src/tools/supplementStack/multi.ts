import { NUTRIENTS } from './data';
import { dayCost, productOf, type Choice, type Tier } from './products';

/** What the reader already takes: separate supplements, and whether iron is wanted. */
export interface Taking {
    covered: ReadonlySet<string>;
    iron: boolean;
}

/** The separate supplements that overlap a multivitamin, and the label nutrients each one covers. */
export const COVERS: Readonly<Record<string, { label: string; keys: readonly string[] }>> = {
    d3k2: { label: 'Vitamin D3 + K2', keys: ['vitd', 'k'] },
    magnesium: { label: 'Magnesium', keys: ['mg'] },
    zinc: { label: 'Zinc', keys: ['zn'] },
    selenium: { label: 'Selenium', keys: ['se'] },
    iodine: { label: 'Iodine', keys: ['i'] },
    b12: { label: 'Vitamin B12', keys: ['b12'] }
};

/** The gaps a multivitamin is bought to fill, and how much each counts. */
const WEIGHT: Readonly<Record<string, number>> = { vitd: 3, i: 3, se: 3, zn: 2, b12: 2, mg: 1, k: 1, b9: 1 };

const SHORT: Readonly<Record<string, string>> = {
    vitd: 'vitamin D3',
    i: 'iodine',
    se: 'selenium',
    zn: 'zinc',
    b12: 'B12',
    mg: 'magnesium',
    k: 'vitamin K',
    b9: 'folate'
};

/** Vitamin D is judged against the 10 µg Swedish advice, the others against the label reference. */
const target = (key: string): number => (key === 'vitd' ? 10 : (NUTRIENTS[key]?.ref ?? 1));

/** A day's amount of one nutrient from the whole pick. */
export const labelTotal = (pk: Choice, key: string): number =>
    pk.items.reduce((sum, it) => sum + (productOf(it).label?.[key] ?? 0) * it.perDay, 0);

const share = (pk: Choice, key: string): number => Math.min(labelTotal(pk, key) / target(key), 1);
const ofLimit = (pk: Choice, key: string): number => labelTotal(pk, key) / (NUTRIENTS[key]?.limit ?? Infinity);
const sum = (keys: readonly string[], f: (key: string) => number): number => keys.reduce((s, k) => s + f(k), 0);
const pct = (x: number): string => `${String(Math.round(x * 100))}%`;

const coveredKeys = (t: Taking): string[] => [...t.covered].flatMap(id => COVERS[id]?.keys ?? []);

/**
 * How well a pick suits the reader, 0-100: filling the gaps they do not already cover (50), the quality of
 * the forms (15), a base of 35, minus doubling up, doses near an upper limit, and iron they do not want.
 */
export function fit(pk: Choice, t: Taking): number {
    const covered = coveredKeys(t);
    const open = Object.keys(WEIGHT).filter(k => !covered.includes(k));
    const wOpen = sum(open, k => WEIGHT[k] ?? 0);
    const cover = wOpen ? (sum(open, k => (WEIGHT[k] ?? 0) * share(pk, k)) / wOpen) * 50 : 50;

    const wCovered = sum(
        covered.filter(k => k in WEIGHT),
        k => WEIGHT[k] ?? 0
    );
    const doubling = wCovered
        ? (sum(covered, k => (WEIGHT[k] ?? 0) * share(pk, k)) / wCovered) * 25 +
          4 * covered.filter(k => ofLimit(pk, k) >= 0.5).length
        : 0;

    const limits = Object.keys(NUTRIENTS).map(k => ofLimit(pk, k));
    const safety = limits.some(x => x > 1) ? 15 : Math.min(10, 5 * limits.filter(x => x >= 0.8).length);

    const iron = labelTotal(pk, 'fe');
    const ironAdjust = t.iron ? (iron >= 10 ? 12 : 0) : iron >= 7 ? -20 : iron > 0 ? -5 : 0;

    const forms = productOf(pk.items[0] ?? { id: '', perDay: 0 }).formScore ?? 5;
    return Math.max(0, Math.min(100, 35 + cover + forms - doubling - safety + ironAdjust));
}

export const tierOf = (score: number): Tier => (score >= 85 ? 'S' : score >= 70 ? 'A' : 'B');

/** Picks best-fit first, ties broken by price. */
export function rank(picks: readonly Choice[], t: Taking): Array<{ pick: Choice; score: number }> {
    return picks
        .map(pick => ({ pick, score: fit(pick, t) }))
        .sort((a, b) => b.score - a.score || (dayCost(a.pick) ?? Infinity) - (dayCost(b.pick) ?? Infinity));
}

const amountOf = (pk: Choice, key: string): string => {
    const total = labelTotal(pk, key);
    const text = `${String(Math.round(total * 10) / 10)} ${NUTRIENTS[key]?.unit ?? ''}`;
    return key === 'vitd' ? `${text} (${String(Math.round(total * 40))} IE)` : text;
};

/** Plain sentences for why a pick ranks as it does for this reader, written from its own label. */
export function reasons(pk: Choice, t: Taking, above?: Choice): string[] {
    const covered = coveredKeys(t);
    const open = Object.keys(WEIGHT).filter(k => !covered.includes(k));
    const out: string[] = [];

    const fills = open.filter(k => share(pk, k) >= 0.6);
    const thin = open.filter(k => share(pk, k) < 0.6);
    if (fills.length)
        out.push(`Covers: ${fills.map(k => `${SHORT[k] ?? k} ${pct(labelTotal(pk, k) / target(k))}`).join(', ')}.`);
    if (thin.length)
        out.push(`Thin on: ${thin.map(k => `${SHORT[k] ?? k} ${pct(labelTotal(pk, k) / target(k))}`).join(', ')}.`);

    const doubled = covered.filter(k => k in WEIGHT && share(pk, k) >= 0.25);
    if (doubled.length) {
        out.push(
            `Doubles up on what you take: ${doubled
                .map(
                    k =>
                        `${SHORT[k] ?? k} ${amountOf(pk, k)}${NUTRIENTS[k]?.limit ? ` (${pct(ofLimit(pk, k))} of its limit)` : ''}`
                )
                .join(', ')}.`
        );
    } else if (covered.length) out.push('Hardly overlaps with what you already take.');

    const near = Object.entries(NUTRIENTS).filter(([k]) => ofLimit(pk, k) >= 0.8);
    if (near.length)
        out.push(`Near an upper limit: ${near.map(([k, n]) => `${n.name} at ${pct(ofLimit(pk, k))}`).join(', ')}.`);

    const iron = labelTotal(pk, 'fe');
    if (iron > 0) out.push(`Holds ${String(iron)} mg iron${t.iron ? ', which you want.' : ', which you do not need.'}`);

    if (above) {
        const gap = (k: string): number => share(pk, k) - share(above, k);
        const more = open
            .filter(k => gap(k) >= 0.2)
            .map(k => `${SHORT[k] ?? k} (${pct(share(pk, k))} against ${pct(share(above, k))})`);
        const less = open
            .filter(k => gap(k) <= -0.2)
            .map(k => `${SHORT[k] ?? k} (${pct(share(pk, k))} against ${pct(share(above, k))})`);
        const mine = dayCost(pk);
        const theirs = dayCost(above);
        const parts = [
            more.length ? `more ${more.join(', ')}` : '',
            less.length ? `less ${less.join(', ')}` : '',
            mine !== null && theirs !== null ? `${mine.toFixed(2)} kr a day against ${theirs.toFixed(2)} kr` : ''
        ].filter(Boolean);
        out.push(
            `Next to ${productOf(above.items[0] ?? { id: '', perDay: 0 }).brand}, the pick above: ${parts.join('; ')}.`
        );
    }
    return out;
}
