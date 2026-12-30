import { readRecord, writeJson } from '../../core/storage';
import { el, req } from '../../core/dom';
import './moneyCheck.css';
import template from './moneyCheckView.html?raw';
import { initBenefits } from './benefitsPane';
import { initEarn } from './earnPane';
import { initInvest } from './investPane';
import { initSafety } from './safetyPane';
import {
    fetchMunicipalities,
    fetchTaxTable,
    monthlyTax,
    type Municipalities,
    type Parish,
    type TaxRow
} from './taxData';

// Named after the tool's earlier name, so that what people typed stays
const STORAGE_KEY = 'everything:salary-budget:v1';
const TABS = ['salary', 'budget', 'invest', 'benefits', 'safety', 'earn'] as const;
type Tab = (typeof TABS)[number];
/** Anything stored or clicked that is not a tab opens the first one. */
const asTab = (value: unknown): Tab => TABS.find(t => t === value) ?? 'salary';
const TYPES = ['Needs', 'Wants', 'Savings'] as const;
type Type = (typeof TYPES)[number];
/** The 50 / 30 / 20 rule of thumb. */
const GUIDE: Record<Type, number> = { Needs: 50, Wants: 30, Savings: 20 };

interface Cost {
    name: string;
    amount: string;
    type: Type;
}

interface Saved {
    tab: Tab;
    gross: string;
    compare: string;
    year: string;
    municipality: string;
    parish: string;
    church: boolean;
    over66: boolean;
    other: string;
    costs: Cost[];
}

const DEFAULT_COSTS: Array<[string, Type]> = [
    ['Rent', 'Needs'],
    ['Food', 'Needs'],
    ['Transport', 'Needs'],
    ['Phone and internet', 'Needs'],
    ['Insurance', 'Needs'],
    ['Subscriptions', 'Wants'],
    ['Eating out and fun', 'Wants'],
    ['Savings', 'Savings']
];

function loadSaved(): Saved {
    const saved: Saved = {
        tab: 'salary',
        gross: '35000',
        compare: '',
        year: '',
        municipality: 'Stockholm',
        parish: '',
        church: false,
        over66: false,
        other: '',
        costs: DEFAULT_COSTS.map(([name, type]) => ({ name, type, amount: '' }))
    };
    const raw = readRecord(STORAGE_KEY) as Partial<Saved>;
    for (const key of ['gross', 'compare', 'year', 'municipality', 'parish', 'other'] as const) {
        const value = raw[key];
        if (typeof value === 'string') saved[key] = value;
    }
    saved.tab = asTab(raw.tab);
    saved.church = raw.church === true;
    saved.over66 = raw.over66 === true;
    if (Array.isArray(raw.costs)) {
        // Whatever was stored, each field has to come out as text
        const stored = (raw.costs as unknown[]).filter(c => typeof c === 'object' && c !== null);
        saved.costs = (stored as Array<Record<keyof Cost, unknown>>).map(c => ({
            name: String(c.name),
            amount: String(c.amount),
            type: TYPES.find(t => t === c.type) ?? 'Needs'
        }));
    }
    return saved;
}

/** Reads "35 000" or "35000,50"; anything else counts as nothing. */
const amount = (text: string): number => {
    const value = Number(text.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(value) && value > 0 ? value : 0;
};
const kr = (value: number): string => `${Math.round(value).toLocaleString('sv-SE')} kr`;

const stat = (label: string, value: string, big = false): HTMLElement => {
    const box = el('div', big ? 'mc-stat is-big' : 'mc-stat');
    box.append(el('span', undefined, label), el('strong', undefined, value));
    return box;
};

export function initMoneyCheck(root: HTMLElement): void {
    root.innerHTML = template;

    const saved = loadSaved();
    const gross = req<HTMLInputElement>('#mc-gross', root);
    const compare = req<HTMLInputElement>('#mc-compare', root);
    const other = req<HTMLInputElement>('#mc-other', root);
    const municipality = req<HTMLSelectElement>('#mc-municipality', root);
    const parish = req<HTMLSelectElement>('#mc-parish', root);
    const year = req<HTMLSelectElement>('#mc-year', root);
    const church = req<HTMLInputElement>('#mc-church', root);
    const old = req<HTMLInputElement>('#mc-old', root);
    const status = req('#mc-status', root);

    const rates = new Map<number, Municipalities>();
    const tables = new Map<string, TaxRow[]>();
    /** What the two lists hold now, so that typing a salary does not fill them again. */
    let listed: { all: Municipalities; municipality: string } | undefined;
    /** Take-home pay of the salary shown, once the tables have arrived. */
    let net: number | null = null;
    let request = 0;

    const persist = (): void => {
        writeJson(STORAGE_KEY, saved);
    };
    let sayTimer: number | undefined;
    const say = (text: string): void => {
        window.clearTimeout(sayTimer);
        status.textContent = text;
        status.hidden = !text;
    };
    /** Not said for saved rates, which are there before anyone could read it. */
    const sayIfSlow = (text: string): void => {
        window.clearTimeout(sayTimer);
        sayTimer = window.setTimeout(() => {
            say(text);
        }, 150);
    };

    // ---- salary ----

    const current = new Date().getFullYear();
    year.replaceChildren(...[current - 1, current, current + 1].map(y => new Option(String(y), String(y))));
    // A year saved long ago may have left the list
    const years = [...year.options].map(o => o.value);
    year.value = years.includes(saved.year) ? saved.year : String(current);
    compare.value = saved.compare;
    gross.value = saved.gross;
    other.value = saved.other;
    church.checked = saved.church;
    old.checked = saved.over66;

    function chosenParish(all: Municipalities): Parish | undefined {
        const parishes = all.get(saved.municipality) ?? [];
        return parishes.find(p => p.name === saved.parish) ?? parishes[0];
    }

    async function renderSalary(): Promise<void> {
        const mine = ++request;
        const chosenYear = Number(year.value);
        const result = req('#mc-result', root);
        const difference = req('#mc-difference', root);
        const sayUnpublished = (what: string): void => {
            net = null;
            result.replaceChildren();
            difference.textContent = '';
            say(`Skatteverket has not published the ${chosenYear} tax ${what} yet: pick another year.`);
        };
        try {
            let all = rates.get(chosenYear);
            if (!all) {
                sayIfSlow('Fetching tax rates from Skatteverket…');
                all = await fetchMunicipalities(chosenYear);
                if (all.size) rates.set(chosenYear, all);
                // A newer choice was made while this one loaded
                if (mine !== request) return;
            }
            if (!all.size) {
                sayUnpublished('rates');
                renderBudget();
                return;
            }
            if (!all.has(saved.municipality)) saved.municipality = 'Stockholm';
            if (listed?.all !== all) {
                municipality.replaceChildren(...[...all.keys()].map(name => new Option(name, name)));
            }
            municipality.value = saved.municipality;
            if (listed?.all !== all || listed.municipality !== saved.municipality) {
                const parishes = all.get(saved.municipality) ?? [];
                parish.replaceChildren(...parishes.map(p => new Option(p.name, p.name)));
                listed = { all, municipality: saved.municipality };
            }
            const picked = chosenParish(all);
            if (picked) parish.value = picked.name;
            req('#mc-parish-field', root).hidden = !saved.church;
            if (!picked) throw new Error('no rate');

            // The table number is the total tax rate, rounded
            const rate = saved.church ? picked.withChurch : picked.base;
            const number = Math.round(rate);
            const id = `${chosenYear}:${number}`;
            let table = tables.get(id);
            if (!table) {
                sayIfSlow('Fetching the tax table…');
                table = await fetchTaxTable(chosenYear, number);
                tables.set(id, table);
            }
            if (mine !== request) return;

            const salary = amount(saved.gross);
            const tax = table.length ? monthlyTax(table, salary, saved.over66) : null;
            if (tax === null) sayUnpublished('table');
            else {
                net = salary - tax;
                say('');
                result.replaceChildren(
                    stat('You keep per month', kr(net), true),
                    stat('Tax per month', kr(tax)),
                    stat('Tax share', salary ? `${((tax / salary) * 100).toFixed(1)} %` : '–'),
                    stat('You keep per year', kr(net * 12)),
                    stat(`Tax table ${number}`, `${rate.toFixed(2)} %`)
                );
                const next = amount(compare.value);
                const nextTax = next ? monthlyTax(table, next, saved.over66) : null;
                const change = nextTax === null ? 0 : next - nextTax - net;
                difference.textContent =
                    nextTax === null
                        ? ''
                        : `You would keep ${kr(next - nextTax)}: ${change >= 0 ? '+' : '−'}${kr(Math.abs(change))} a month`;
            }
        } catch {
            if (mine !== request) return;
            net = null;
            result.replaceChildren();
            say('Skatteverket’s data service did not answer. Try again in a moment.');
        }
        renderBudget();
    }

    // ---- budget ----

    function renderBudget(): void {
        const income = (net ?? 0) + amount(saved.other);
        req('#mc-net-label', root).textContent =
            net === null ? 'Take-home pay: not worked out yet' : `Take-home pay: ${kr(net)}`;
        const totals: Record<Type, number> = { Needs: 0, Wants: 0, Savings: 0 };
        for (const cost of saved.costs) totals[cost.type] += amount(cost.amount);
        const spent = totals.Needs + totals.Wants + totals.Savings;
        const left = income - spent;

        const result = req('#mc-budget-result', root);
        result.replaceChildren(
            stat(left >= 0 ? 'Left over per month' : 'Short per month', kr(Math.abs(left)), true),
            stat('Income', kr(income)),
            stat('Planned', kr(spent)),
            stat('Saved per year', kr(totals.Savings * 12))
        );
        result.classList.toggle('is-short', left < 0);

        req('#mc-shares', root).replaceChildren(
            ...TYPES.map(type => {
                const share = income ? (totals[type] / income) * 100 : 0;
                const row = el('div', 'mc-share');
                const bar = el('i');
                bar.style.width = `${Math.min(100, share)}%`;
                row.append(
                    el('span', undefined, type),
                    el('strong', undefined, `${kr(totals[type])} · ${share.toFixed(0)} % (guide ${GUIDE[type]} %)`),
                    bar
                );
                return row;
            })
        );
    }

    function renderCosts(): void {
        req('#mc-rows', root).replaceChildren(
            ...saved.costs.map((cost, i) => {
                const row = el('div', 'mc-cost');
                const name = el('input', 'mc-input mc-name');
                name.value = cost.name;
                name.setAttribute('aria-label', 'Cost name');
                const value = el('input', 'mc-input');
                value.value = cost.amount;
                value.inputMode = 'numeric';
                value.placeholder = '0';
                value.setAttribute('aria-label', `${cost.name} per month`);
                const type = el('select', 'mc-select');
                type.setAttribute('aria-label', `${cost.name} type`);
                type.replaceChildren(...TYPES.map(t => new Option(t, t)));
                type.value = cost.type;
                const remove = el('button', 'btn-text-link', '✕');
                remove.type = 'button';
                remove.setAttribute('aria-label', `Remove ${cost.name}`);

                name.addEventListener('input', () => {
                    cost.name = name.value;
                    persist();
                });
                value.addEventListener('input', () => {
                    cost.amount = value.value;
                    persist();
                    renderBudget();
                });
                type.addEventListener('change', () => {
                    cost.type = TYPES.find(t => t === type.value) ?? 'Needs';
                    persist();
                    renderBudget();
                });
                remove.addEventListener('click', () => {
                    saved.costs.splice(i, 1);
                    persist();
                    renderCosts();
                    renderBudget();
                });
                row.append(name, value, el('span', undefined, 'kr'), type, remove);
                return row;
            })
        );
    }

    // ---- events ----

    const tabs = root.querySelectorAll<HTMLButtonElement>('#mc-tabs button');
    const showTab = (tab: Saved['tab']): void => {
        saved.tab = tab;
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        root.querySelectorAll<HTMLElement>('[data-pane]').forEach(p => {
            p.hidden = p.dataset['pane'] !== tab;
        });
        persist();
    };
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            const tab = b.dataset['tab'];
            showTab(asTab(tab));
        });
    });

    const update = (): void => {
        saved.gross = gross.value;
        saved.compare = compare.value;
        saved.year = year.value;
        saved.church = church.checked;
        saved.over66 = old.checked;
        persist();
        void renderSalary();
    };
    gross.addEventListener('input', update);
    compare.addEventListener('input', update);
    church.addEventListener('change', update);
    old.addEventListener('change', update);
    year.addEventListener('change', update);
    municipality.addEventListener('change', () => {
        saved.municipality = municipality.value;
        saved.parish = '';
        update();
    });
    parish.addEventListener('change', () => {
        saved.parish = parish.value;
        update();
    });
    other.addEventListener('input', () => {
        saved.other = other.value;
        persist();
        renderBudget();
    });
    req('#mc-add', root).addEventListener('click', () => {
        saved.costs.push({ name: 'New cost', amount: '', type: 'Needs' });
        persist();
        renderCosts();
    });

    initBenefits(root, saved.gross);
    initInvest(root);
    initSafety(root);
    initEarn(root);
    showTab(saved.tab);
    renderCosts();
    void renderSalary();
}
