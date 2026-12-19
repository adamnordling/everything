/** What a month of use costs on each model, and what a monthly budget buys. */

import { el } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import type { Model } from './data';
import { dateText, money, monthlyCost, ranked, requestCost, score, type Usage } from './insights';
import { PLANS_CHECKED, VENDORS, priceLabel } from './plans';
import { link, node, planChips, type Hub } from './ui';

const KEY = 'everything:ai-models:cost:v1';
const SHOWN = 30;

interface Plan extends Usage {
    /** Only models scoring at least this share of the best one. */
    bar: number;
    free: boolean;
    budget: number;
}

const PRESETS: [string, Partial<Plan>][] = [
    ['Chatbot', { perDay: 100, inputTokens: 1500, outputTokens: 400, cached: 0 }],
    ['Coding agent', { perDay: 150, inputTokens: 30_000, outputTokens: 1500, cached: 0.7 }],
    ['Docs Q&A', { perDay: 300, inputTokens: 6000, outputTokens: 500, cached: 0 }],
    ['Bulk summaries', { perDay: 1000, inputTokens: 4000, outputTokens: 300, cached: 0 }]
];

const BARS: [number, string][] = [
    [0, 'Any model'],
    [0.5, 'Half the top score'],
    [0.7, '70% of the top score'],
    [0.85, '85% of the top score']
];

type NumberKey = 'perDay' | 'inputTokens' | 'outputTokens' | 'cached' | 'days' | 'budget';

const FALLBACK: Plan = { ...(PRESETS[1]?.[1] as Usage), days: 30, bar: 0.7, free: false, budget: 20 };

function load(): Plan {
    const saved = readRecord(KEY);
    const number = (key: NumberKey, min: number, max: number): number => {
        const value = saved[key];
        return typeof value === 'number' && value >= min && value <= max ? value : FALLBACK[key];
    };
    return {
        perDay: number('perDay', 1, 1e6),
        inputTokens: number('inputTokens', 1, 2e6),
        outputTokens: number('outputTokens', 1, 2e5),
        cached: number('cached', 0, 0.95),
        days: number('days', 1, 31),
        bar: BARS.find(([v]) => v === saved['bar'])?.[0] ?? FALLBACK.bar,
        free: saved['free'] === true,
        budget: number('budget', 1, 1e6)
    };
}

export function mountCost(root: HTMLElement, hub: Hub): { refresh: () => void } {
    const plan = load();

    const smart = ranked(hub.list, 'intelligence');
    const top = smart[0] ? (score(smart[0], 'intelligence') ?? 0) : 0;

    const results = node('div');
    const plansBox = node('div', 'am-plan-grid');
    const runwayBox = node('div', 'am-compare');

    function numberField(label: string, key: Exclude<NumberKey, 'cached'>, hint: string): HTMLElement {
        const input = el('input', 'am-input');
        input.type = 'number';
        input.min = '1';
        input.value = String(plan[key]);
        input.addEventListener('input', () => {
            const value = Number(input.value);
            if (!Number.isFinite(value) || value < 1) return;
            plan[key] = value;
            save();
        });
        return node('label', 'am-field', node('span', undefined, label), input, node('small', undefined, hint));
    }

    function save(): void {
        writeJson(KEY, plan);
        drawResults();
    }

    /** Flat plans, with the ones inside the monthly budget marked. Only dollar prices can be compared with it. */
    function drawPlans(): void {
        plansBox.replaceChildren(
            ...VENDORS.map(v =>
                node(
                    'article',
                    'am-limit',
                    node('h3', undefined, v.name),
                    ...v.plans.map(p =>
                        node(
                            'div',
                            `am-plan${p.currency === 'USD' && p.price > 0 && p.price <= plan.budget ? ' fit' : ''}`,
                            node(
                                'span',
                                'am-plan-name',
                                node('strong', undefined, p.name),
                                node('em', undefined, priceLabel(p))
                            ),
                            node('small', undefined, p.models),
                            node('small', undefined, p.usage),
                            node('small', 'am-plan-code', p.coding)
                        )
                    ),
                    link(v.href, 'Pricing page ↗')
                )
            )
        );
    }

    /** How long a plan that is a pot of dollars lasts, when each request is charged at the model's price. */
    function drawRunway(models: Model[]): void {
        const pots = VENDORS.flatMap(v =>
            v.plans.flatMap(p => (p.credits ? [{ vendor: v.name, plan: p, credits: p.credits }] : []))
        );
        const lasts = (credits: number, each: number): HTMLElement => {
            const days = credits / (each * plan.perDay);
            const state = days >= plan.days ? 'am-win' : days >= plan.days / 3 ? 'am-warn' : 'am-bad';
            const time =
                days >= plan.days
                    ? 'All month'
                    : days >= 1
                      ? `${String(Math.floor(days))} days`
                      : `${String(Math.max(1, Math.round(days * 24)))} hours`;
            return node('td', state, `${time} · ${Math.floor(credits / each).toLocaleString('en-US')} requests`);
        };
        runwayBox.replaceChildren(
            node(
                'table',
                undefined,
                node(
                    'thead',
                    undefined,
                    node(
                        'tr',
                        undefined,
                        node('th', undefined, 'Model, smartest first'),
                        node('th', undefined, 'One request'),
                        ...pots.map(({ vendor, plan: p }) =>
                            node(
                                'th',
                                undefined,
                                `${vendor} ${p.name}`,
                                node('small', undefined, `${priceLabel(p)} for $${String(p.credits)} of use`)
                            )
                        )
                    )
                ),
                node(
                    'tbody',
                    undefined,
                    ...models
                        .filter(m => !m.free)
                        .slice(0, 8)
                        .map(m =>
                            node(
                                'tr',
                                undefined,
                                node('th', undefined, m.name),
                                node('td', undefined, money(requestCost(m, plan))),
                                ...pots.map(({ credits }) => lasts(credits, requestCost(m, plan)))
                            )
                        )
                )
            )
        );
    }

    function drawResults(): void {
        drawPlans();
        const floor = top * plan.bar;
        const pool = hub.list.filter(m => (plan.free || !m.free) && (score(m, 'intelligence') ?? 0) >= floor);
        const costed = ranked(pool, 'intelligence')
            .map(m => ({ m, month: monthlyCost(m, plan), each: requestCost(m, plan) }))
            .sort((a, b) => a.month - b.month || (score(b.m, 'intelligence') ?? 0) - (score(a.m, 'intelligence') ?? 0));
        const affordable = costed
            .filter(c => c.month <= plan.budget)
            .sort((a, b) => (score(b.m, 'intelligence') ?? 0) - (score(a.m, 'intelligence') ?? 0));
        drawRunway(
            [...costed]
                .sort((a, b) => (score(b.m, 'intelligence') ?? 0) - (score(a.m, 'intelligence') ?? 0))
                .map(c => c.m)
        );
        const worst = Math.max(0.01, ...costed.slice(0, SHOWN).map(c => c.month));

        const tile = (title: string, entry: { m: Model; month: number } | undefined, note: string): HTMLElement =>
            node(
                'div',
                'am-best am-static',
                node('span', 'am-kicker', title),
                entry ? node('strong', undefined, entry.m.name) : node('strong', undefined, 'None'),
                entry && node('span', 'am-best-vendor', entry.m.vendor),
                entry &&
                    node(
                        'span',
                        'am-best-detail',
                        `${money(entry.month)} per month · ${String(score(entry.m, 'intelligence') ?? 0)} pts`
                    ),
                node('small', undefined, note)
            );

        results.replaceChildren(
            node(
                'div',
                'am-best-grid',
                tile('Cheapest that qualifies', costed[0], 'Lowest monthly bill among the models that pass the bar'),
                tile(
                    `Smartest for ${money(plan.budget)} a month`,
                    affordable[0],
                    'Highest score that stays inside the budget'
                ),
                tile(
                    'Smartest that qualifies',
                    [...costed].sort(
                        (a, b) => (score(b.m, 'intelligence') ?? 0) - (score(a.m, 'intelligence') ?? 0)
                    )[0],
                    'Highest score of the models that pass, whatever it costs'
                )
            ),
            node(
                'div',
                'am-cost-table',
                node(
                    'div',
                    'am-head-row am-cost-head',
                    node('span', undefined, 'Model'),
                    node('span', undefined, 'Per month'),
                    node('span', 'am-cell', 'Per request'),
                    node('span', 'am-cell', 'Score'),
                    node('span', undefined, 'In a plan')
                ),
                ...costed.slice(0, SHOWN).map(({ m, month, each }) => {
                    const bar = node('span', 'am-bar', node('i'));
                    (bar.firstElementChild as HTMLElement).style.width =
                        `${String(Math.max(3, (month / worst) * 100))}%`;
                    return node(
                        'div',
                        'am-cost-row',
                        node('span', 'am-name', node('strong', undefined, m.name), node('small', undefined, m.vendor)),
                        node('span', 'am-score', m.free ? 'Free' : money(month), bar),
                        node('span', 'am-cell', m.free ? 'Free' : money(each)),
                        node('span', 'am-cell', String(score(m, 'intelligence') ?? 0)),
                        node('span', 'am-plans', ...planChips(m))
                    );
                })
            ),
            ...(costed.length === 0 ? [node('p', 'am-empty', 'No model passes that bar.')] : []),
            ...(costed.length > SHOWN
                ? [node('p', 'am-legend', `Showing the ${String(SHOWN)} cheapest of ${String(costed.length)}.`)]
                : [])
        );
    }

    const presetBar = node(
        'div',
        'am-chips',
        ...PRESETS.map(([name, values]) => {
            const chip = el('button', 'am-chip', name);
            chip.type = 'button';
            chip.addEventListener('click', () => {
                Object.assign(plan, values);
                draw();
                save();
            });
            return chip;
        })
    );

    const cached = el('input', 'am-input');
    const barSelect = el('select', 'am-select');
    const freeBox = el('input');

    function draw(): void {
        cached.type = 'number';
        cached.min = '0';
        cached.max = '95';
        cached.value = String(Math.round(plan.cached * 100));
        cached.oninput = (): void => {
            const value = Number(cached.value);
            if (!Number.isFinite(value) || value < 0 || value > 95) return;
            plan.cached = value / 100;
            save();
        };
        barSelect.replaceChildren(
            ...BARS.map(
                ([value, text]) =>
                    new Option(
                        value === 0 ? text : `${text} (${String(Math.round(top * value))}+)`,
                        String(value),
                        false,
                        value === plan.bar
                    )
            )
        );
        barSelect.onchange = (): void => {
            plan.bar = Number(barSelect.value);
            save();
        };
        freeBox.type = 'checkbox';
        freeBox.checked = plan.free;
        freeBox.onchange = (): void => {
            plan.free = freeBox.checked;
            save();
        };
        form.replaceChildren(
            numberField('Requests per day', 'perDay', 'Messages or agent steps'),
            numberField('Input tokens per request', 'inputTokens', 'About 750 words per 1,000'),
            numberField('Output tokens per request', 'outputTokens', 'What the model writes back'),
            node(
                'label',
                'am-field',
                node('span', undefined, 'Input read from cache, %'),
                cached,
                node('small', undefined, 'Repeated context is cheaper')
            ),
            numberField('Days per month', 'days', 'Days you use it'),
            numberField('Monthly budget, $', 'budget', 'For the smartest-in-budget tile'),
            node(
                'label',
                'am-field',
                node('span', undefined, 'Quality bar'),
                barSelect,
                node('small', undefined, 'On the Intelligence Index')
            ),
            node('label', 'am-check', freeBox, 'Include free models')
        );
        drawResults();
    }

    const form = node('div', 'am-fields am-cost-form');

    root.append(
        node(
            'section',
            'am-section',
            node('h2', 'am-title', 'What will it cost?'),
            node(
                'p',
                'am-sub',
                'Pay-as-you-go API prices for your usage. Pick a starting point, then change the numbers.'
            ),
            presetBar,
            form,
            results
        ),
        node(
            'section',
            'am-section',
            node('h2', 'am-title', 'Or a flat monthly plan'),
            node(
                'p',
                'am-sub',
                `Many models are also sold as a subscription, which can be far cheaper than the API if you use them a lot. Plans with a dollar price up to your budget are outlined. Read on ${dateText(PLANS_CHECKED)}; prices marked kr are what the vendor showed in Sweden, VAT included.`
            ),
            plansBox,
            node('h3', 'am-title am-sub-title', 'Plans that are a pot of dollars'),
            node(
                'p',
                'am-sub',
                'GitHub Copilot lists nearly every model on every plan, but each plan is money to spend, not an allowance: Pro is $10 for $15 of usage, charged per request at the model\u2019s price. A cheap model makes that last a month, and a top model in a long coding session can drain it in hours. This is how long each pot lasts at the usage you set above.'
            ),
            runwayBox,
            node(
                'p',
                'am-legend',
                'Plans cap your usage, by the hour and by the week, so heavy agent work can run into the limit. The API has no cap, you just pay for what you use. Many plans also include a coding agent, such as Claude Code, Codex or Antigravity.'
            )
        )
    );
    draw();
    return { refresh: drawResults };
}
