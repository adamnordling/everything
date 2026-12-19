/** The leaderboard: any category, filtered and sorted every way that helps choosing. */

import { el } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import type { Model } from './data';
import {
    DAY,
    ago,
    blended,
    dateText,
    money,
    priceText,
    ranked,
    reasons,
    score,
    tokens,
    vendorClaim,
    type Category
} from './insights';
import { plansFor } from './plans';
import { badges, link, modelUrl, node, pinButton, planChips, type BoardPreset, type Child, type Hub } from './ui';

const KEY = 'everything:ai-models:board:v1';
const PAGE = 40;

type Sort = 'score' | 'new' | 'price' | 'context' | 'value';
type Scope = 'all' | 'open' | 'free';

interface Filters {
    category: string;
    scope: Scope;
    sort: Sort;
    /** Released within this many days; 0 for any time. */
    age: number;
    vendor: string;
    input: string;
    output: string;
    reasoning: boolean;
    tools: boolean;
    structured: boolean;
    /** Most dollars per million output tokens; 0 for any. */
    maxPrice: number;
    /** Fewest context tokens; 0 for any. */
    minContext: number;
    query: string;
}

const SORTS: [Sort, string][] = [
    ['score', 'Best score'],
    ['new', 'Newest'],
    ['price', 'Cheapest'],
    ['context', 'Longest context'],
    ['value', 'Best value']
];

const AGES: [number, string][] = [
    [0, 'Any time'],
    [30, 'Last 30 days'],
    [90, 'Last 90 days'],
    [365, 'Last year']
];

const MODES: [string, string][] = [
    ['', 'Any'],
    ['image', 'Image'],
    ['audio', 'Audio'],
    ['video', 'Video'],
    ['file', 'Files']
];

const OUT_MODES: [string, string][] = [
    ['', 'Any'],
    ['text', 'Text'],
    ['image', 'Images'],
    ['audio', 'Audio'],
    ['video', 'Video']
];

const PRICES: [number, string][] = [
    [0, 'Any price'],
    [1, 'Up to $1 out'],
    [5, 'Up to $5 out'],
    [15, 'Up to $15 out'],
    [30, 'Up to $30 out']
];

const CONTEXTS: [number, string][] = [
    [0, 'Any context'],
    [128_000, '128k or more'],
    [200_000, '200k or more'],
    [1_000_000, '1M or more']
];

const pick = <T extends string | number>(value: unknown, options: [T, string][], fallback: T): T =>
    options.find(([v]) => v === value)?.[0] ?? fallback;

function load(categories: Category[]): Filters {
    const saved = readRecord(KEY);
    return {
        category: categories.find(c => c.id === saved['category'])?.id ?? 'intelligence',
        scope: pick<Scope>(
            saved['scope'],
            [
                ['all', ''],
                ['open', ''],
                ['free', '']
            ],
            'all'
        ),
        sort: pick(saved['sort'], SORTS, 'score'),
        age: pick(saved['age'], AGES, 0),
        vendor: typeof saved['vendor'] === 'string' ? saved['vendor'] : '',
        input: pick(saved['input'], MODES, ''),
        output: pick(saved['output'], OUT_MODES, ''),
        reasoning: saved['reasoning'] === true,
        tools: saved['tools'] === true,
        structured: saved['structured'] === true,
        maxPrice: pick(saved['maxPrice'], PRICES, 0),
        minContext: pick(saved['minContext'], CONTEXTS, 0),
        query: typeof saved['query'] === 'string' ? saved['query'] : ''
    };
}

function field(label: string, control: HTMLElement): HTMLElement {
    return node('label', 'am-field', node('span', undefined, label), control);
}

function select<T extends string | number>(
    options: [T, string][],
    value: T,
    onChange: (value: T) => void
): HTMLElement {
    const made = el('select', 'am-select');
    for (const [v, text] of options) made.append(new Option(text, String(v), false, v === value));
    made.addEventListener('change', () => {
        const chosen = options.find(([v]) => String(v) === made.value)?.[0];
        if (chosen !== undefined) onChange(chosen);
    });
    return made;
}

function check(label: string, on: boolean, onChange: (on: boolean) => void): HTMLElement {
    const box = el('input');
    box.type = 'checkbox';
    box.checked = on;
    box.addEventListener('change', () => {
        onChange(box.checked);
    });
    return node('label', 'am-check', box, label);
}

/** Points per dollar at the blended price; free models have no price to divide by, so they come first. */
const cmp = (a: number, b: number): number => (a === b ? 0 : a > b ? 1 : -1);

const valueOf = (m: Model, category: string): number =>
    m.free ? Number.POSITIVE_INFINITY : (score(m, category) ?? 0) / Math.max(blended(m), 0.001);

export function mountBoard(root: HTMLElement, hub: Hub): { refresh: () => void; apply: (preset: BoardPreset) => void } {
    const f = load(hub.categories);
    const open = new Set<string>();
    let shown = PAGE;

    const vendors = [...new Set(hub.list.map(m => m.vendor))].sort(
        (a, b) => hub.list.filter(m => m.vendor === b).length - hub.list.filter(m => m.vendor === a).length
    );

    const category = (): Category => hub.categories.find(c => c.id === f.category) ?? (hub.categories[0] as Category);

    function matching(): Model[] {
        const needle = f.query.trim().toLowerCase();
        const pool = f.scope === 'free' ? hub.all.filter(m => m.free) : hub.list;
        const kept = pool.filter(
            m =>
                (f.scope !== 'open' || m.open) &&
                (f.age === 0 || m.created >= Date.now() - f.age * DAY) &&
                (!f.vendor || m.vendor === f.vendor) &&
                (!f.input || m.inputModes.includes(f.input)) &&
                (!f.output || m.outputModes.includes(f.output)) &&
                (!f.reasoning || m.reasoning) &&
                (!f.tools || m.tools) &&
                (!f.structured || m.structured) &&
                (f.maxPrice === 0 || m.output <= f.maxPrice) &&
                m.context >= f.minContext &&
                (!needle || `${m.name} ${m.vendor} ${m.id}`.toLowerCase().includes(needle))
        );
        const id = f.category;
        // Open and free models are few and often untested, so they stay listed below the scored ones
        const scored = ranked(kept, id);
        const base =
            f.sort !== 'score'
                ? kept
                : f.scope === 'all'
                  ? scored
                  : [...scored, ...kept.filter(m => score(m, id) === null)];
        const by: Record<Sort, (a: Model, b: Model) => number> = {
            score: () => 0,
            new: (a, b) => b.created - a.created,
            price: (a, b) => blended(a) - blended(b) || (score(b, id) ?? 0) - (score(a, id) ?? 0),
            context: (a, b) => b.context - a.context,
            value: (a, b) => cmp(valueOf(b, id), valueOf(a, id)) || (score(b, id) ?? 0) - (score(a, id) ?? 0)
        };
        return f.sort === 'value' && f.scope === 'all' ? ranked(base, id).sort(by.value) : [...base].sort(by[f.sort]);
    }

    function details(m: Model): HTMLElement {
        const why = reasons(m, hub.list, hub.categories);
        const claim = vendorClaim(m);
        const plans = plansFor(m);
        const grades = hub.categories.flatMap(c => {
            const own = score(m, c.id);
            if (own === null) return [];
            const list = ranked(hub.list, c.id);
            const place = list.filter(o => (score(o, c.id) ?? 0) > own).length + 1;
            return [
                node(
                    'li',
                    undefined,
                    node('span', undefined, c.label),
                    node('strong', undefined, String(Math.round(own))),
                    node('small', undefined, `#${String(place)} of ${String(list.length)}`)
                )
            ];
        });
        const spec = (name: string, value: Child): HTMLElement | false =>
            Boolean(value) && node('div', undefined, node('dt', undefined, name), node('dd', undefined, value));

        return node(
            'div',
            'am-detail',
            why.length > 0 &&
                node(
                    'div',
                    undefined,
                    node('h4', undefined, 'Why it stands out'),
                    node('ul', 'am-why', ...why.map(r => node('li', undefined, r.text)))
                ),
            claim && node('blockquote', 'am-claim', node('span', undefined, 'The vendor says'), claim),
            plans.length > 0 &&
                node(
                    'div',
                    undefined,
                    node('h4', undefined, 'Included in a plan'),
                    node(
                        'ul',
                        'am-why',
                        ...plans.map(p =>
                            node('li', undefined, `${p.label} (${p.price}): ${p.plan.usage}. ${p.plan.coding}.`)
                        )
                    )
                ),
            grades.length > 0 &&
                node('div', undefined, node('h4', undefined, 'All its scores'), node('ul', 'am-grades', ...grades)),
            node(
                'dl',
                'am-spec',
                spec('Released', `${dateText(m.created)} (${ago(m.created)})`),
                spec('Context', `${tokens(m.context)} tokens`),
                spec('Longest answer', m.maxOutput ? `${tokens(m.maxOutput)} tokens` : ''),
                spec('Cached input', m.cacheRead !== null ? `${money(m.cacheRead)} per 1M` : ''),
                spec('Batch price', m.batch ? `${money(m.batch.input)} in · ${money(m.batch.output)} out per 1M` : ''),
                spec('Knowledge up to', m.cutoff ?? ''),
                spec('Retires', m.retires ? dateText(m.retires) : ''),
                spec('Takes in', m.inputModes.join(', ')),
                spec('Gives out', m.outputModes.join(', ')),
                spec(
                    'Can',
                    [m.reasoning && 'think', m.tools && 'call tools', m.structured && 'return JSON']
                        .filter(Boolean)
                        .join(', ')
                )
            ),
            node(
                'div',
                'am-actions',
                pinButton(hub, m),
                link(modelUrl(m), 'OpenRouter ↗'),
                m.hf ? link(`https://huggingface.co/${m.hf}`, 'Hugging Face ↗') : false
            )
        );
    }

    function row(m: Model, place: number, best: number, floor: number): HTMLElement[] {
        const own = score(m, f.category);
        const pct = own === null ? 0 : Math.max(4, ((own - floor) / Math.max(1, best - floor)) * 100);
        const toggle = el('button', 'am-row');
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', String(open.has(m.id)));
        const bar = node('span', 'am-bar', node('i'));
        (bar.firstElementChild as HTMLElement).style.width = `${String(pct)}%`;
        toggle.append(
            node('span', 'am-rank', f.sort === 'score' ? String(place) : '·'),
            node(
                'span',
                'am-name',
                node('strong', undefined, m.name),
                node('small', undefined, m.vendor),
                node('span', 'am-badges', ...badges(m))
            ),
            node('span', 'am-score', own === null ? '—' : String(Math.round(own)), own !== null && bar),
            node('span', 'am-plans', ...planChips(m)),
            node('span', 'am-cell am-when', ago(m.created)),
            node('span', 'am-cell', tokens(m.context)),
            node('span', 'am-cell', m.free ? 'Free' : `${priceText(m, m.input)} / ${priceText(m, m.output)}`),
            node('span', 'am-cell', m.free ? 'free' : own === null ? '—' : valueOf(m, f.category).toFixed(1))
        );
        toggle.addEventListener('click', () => {
            if (!open.delete(m.id)) open.add(m.id);
            draw();
        });
        return [toggle, ...(open.has(m.id) ? [details(m)] : [])];
    }

    function controls(): HTMLElement {
        const set = <K extends keyof Filters>(key: K, value: Filters[K]): void => {
            f[key] = value;
            shown = PAGE;
            writeJson(KEY, f);
            draw();
        };
        const groups = ['General', 'Professional', 'Design Arena'] as const;
        const categorySelect = el('select', 'am-select');
        for (const group of groups) {
            const part = el('optgroup');
            part.label = group;
            for (const c of hub.categories.filter(x => x.group === group)) {
                part.append(
                    new Option(
                        `${c.label} (${String(hub.list.filter(m => score(m, c.id) !== null).length)})`,
                        c.id,
                        false,
                        c.id === f.category
                    )
                );
            }
            if (part.children.length > 0) categorySelect.append(part);
        }
        categorySelect.addEventListener('change', () => {
            set('category', categorySelect.value);
        });

        const scopes: [Scope, string][] = [
            ['all', 'All'],
            ['open', 'Open weights'],
            ['free', 'Free']
        ];
        const scopeBar = node(
            'div',
            'am-chips',
            ...scopes.map(([id, text]) => {
                const chip = el('button', `am-chip${id === f.scope ? ' on' : ''}`, text);
                chip.type = 'button';
                chip.addEventListener('click', () => {
                    set('scope', id);
                });
                return chip;
            })
        );

        const search = el('input', 'am-search');
        search.type = 'search';
        search.placeholder = 'Search models or vendors';
        search.value = f.query;
        search.setAttribute('aria-label', 'Search models');
        search.addEventListener('input', () => {
            f.query = search.value;
            shown = PAGE;
            writeJson(KEY, f);
            drawList();
        });

        return node(
            'div',
            'am-controls',
            scopeBar,
            node(
                'div',
                'am-fields',
                field('Category', categorySelect),
                field(
                    'Sort by',
                    select(SORTS, f.sort, v => {
                        set('sort', v);
                    })
                ),
                field(
                    'Released',
                    select(AGES, f.age, v => {
                        set('age', v);
                    })
                ),
                field(
                    'Vendor',
                    select<string>([['', 'Any vendor'], ...vendors.map<[string, string]>(v => [v, v])], f.vendor, v => {
                        set('vendor', v);
                    })
                ),
                field(
                    'Takes in',
                    select(MODES, f.input, v => {
                        set('input', v);
                    })
                ),
                field(
                    'Gives out',
                    select(OUT_MODES, f.output, v => {
                        set('output', v);
                    })
                ),
                field(
                    'Price',
                    select(PRICES, f.maxPrice, v => {
                        set('maxPrice', v);
                    })
                ),
                field(
                    'Context',
                    select(CONTEXTS, f.minContext, v => {
                        set('minContext', v);
                    })
                )
            ),
            node(
                'div',
                'am-checks',
                check('Reasoning', f.reasoning, on => {
                    set('reasoning', on);
                }),
                check('Tool calling', f.tools, on => {
                    set('tools', on);
                }),
                check('Structured output', f.structured, on => {
                    set('structured', on);
                }),
                search
            )
        );
    }

    const head = node(
        'div',
        'am-head-row',
        node('span', undefined, '#'),
        node('span', undefined, 'Model'),
        node('span', undefined, 'Score'),
        node('span', undefined, 'In a plan'),
        node('span', 'am-cell am-when', 'Released'),
        node('span', 'am-cell', 'Context'),
        node('span', 'am-cell', 'In / out $ per 1M'),
        node('span', 'am-cell', 'Pts per $')
    );
    const legend = node('p', 'am-legend');
    const table = node('div', 'am-table');
    const more = el('button', 'am-more');
    more.type = 'button';
    more.addEventListener('click', () => {
        shown += PAGE;
        drawList();
    });
    const list = node('div', 'am-list');
    const controlsBox = node('div');

    function drawList(): void {
        const found = matching();
        const c = category();
        const scores = found.map(m => score(m, c.id)).filter((s): s is number => s !== null);
        const best = Math.max(0, ...scores);
        // Elo ratings sit close together, so their bars start near the lowest
        const floor = c.group === 'Design Arena' && scores.length > 0 ? Math.min(...scores) - 20 : 0;

        legend.textContent = `${String(found.length)} models · ${c.about}${f.sort === 'score' ? '' : ' · models without a score are included'}`;
        list.replaceChildren(...found.slice(0, shown).flatMap((m, i) => row(m, i + 1, best, floor)));
        if (found.length === 0) list.append(node('p', 'am-empty', 'Nothing matches these filters.'));
        more.hidden = found.length <= shown;
        more.textContent = `Show ${String(Math.min(PAGE, found.length - shown))} more`;
    }

    function draw(): void {
        controlsBox.replaceChildren(controls());
        drawList();
    }

    table.append(head, list);
    root.append(controlsBox, legend, table, more);
    draw();

    function apply(preset: BoardPreset): void {
        Object.assign(f, {
            category: hub.categories.find(c => c.id === preset.category)?.id ?? f.category,
            scope: preset.scope ?? 'all',
            sort: preset.sort ?? 'score',
            age: 0,
            vendor: '',
            input: '',
            output: '',
            reasoning: false,
            tools: false,
            structured: false,
            maxPrice: 0,
            minContext: 0,
            query: ''
        });
        shown = PAGE;
        writeJson(KEY, f);
        draw();
    }

    return { refresh: drawList, apply };
}
