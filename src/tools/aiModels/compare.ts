/** Pinned models side by side: every score they have, prices, specs, and the best value in each row marked. */

import { el } from '../../core/dom';
import type { Model } from './data';
import { ago, blended, dateText, money, priceText, ranked, score, tokens, type Category } from './insights';
import { plansFor } from './plans';
import { link, modelUrl, node, type Hub } from './ui';

interface Metric {
    group: string;
    label: string;
    /** The number the models are judged by, when one value is better than another. */
    value: (m: Model) => number | null;
    /** Which direction wins. */
    best: 'high' | 'low' | 'none';
    show: (m: Model) => string;
}

const GROUPS: Record<Category['group'], string> = {
    General: 'Scores',
    Professional: 'Professional scores',
    'Design Arena': 'Design ratings'
};

/** One row for each category any of the models has a score in, with the place among all models. */
function scoreMetrics(hub: Hub, models: Model[]): Metric[] {
    return hub.categories
        .filter(c => models.some(m => score(m, c.id) !== null))
        .map(c => {
            const list = ranked(hub.list, c.id);
            return {
                group: GROUPS[c.group],
                label: c.label,
                value: m => score(m, c.id),
                best: 'high',
                show: (m): string => {
                    const own = score(m, c.id);
                    if (own === null) return '—';
                    const place = list.filter(o => (score(o, c.id) ?? 0) > own).length + 1;
                    return `${String(Math.round(own))} · #${String(place)} of ${String(list.length)}`;
                }
            };
        });
}

const yes = (label: string, on: (m: Model) => boolean): Metric => ({
    group: 'Features',
    label,
    value: m => (on(m) ? 1 : 0),
    best: 'high',
    show: m => (on(m) ? 'Yes' : 'No')
});

/** Points of intelligence for each blended dollar: how much smartness a dollar buys. */
const pointsPerDollar = (m: Model): number | null => {
    const own = score(m, 'intelligence');
    return own === null || m.free ? null : own / Math.max(blended(m), 0.001);
};

const OTHER: Metric[] = [
    {
        group: 'Price',
        label: 'Input $ per 1M',
        value: m => m.input,
        best: 'low',
        show: m => priceText(m, m.input)
    },
    {
        group: 'Price',
        label: 'Output $ per 1M',
        value: m => m.output,
        best: 'low',
        show: m => priceText(m, m.output)
    },
    {
        group: 'Price',
        label: 'Blended $ per 1M',
        value: blended,
        best: 'low',
        show: m => priceText(m, blended(m))
    },
    {
        group: 'Price',
        label: 'Cached input $ per 1M',
        value: m => m.cacheRead,
        best: 'low',
        show: m => (m.cacheRead === null ? '—' : money(m.cacheRead))
    },
    {
        group: 'Price',
        label: 'Batch $ in / out per 1M',
        value: m => (m.batch ? (3 * m.batch.input + m.batch.output) / 4 : null),
        best: 'low',
        show: m => (m.batch ? `${money(m.batch.input)} / ${money(m.batch.output)}` : '—')
    },
    {
        group: 'Price',
        label: 'Intelligence points per $',
        value: pointsPerDollar,
        best: 'high',
        show: (m): string => {
            const value = pointsPerDollar(m);
            return m.free ? 'Free' : value === null ? '—' : value.toFixed(1);
        }
    },
    { group: 'Specs', label: 'Context', value: m => m.context, best: 'high', show: m => tokens(m.context) },
    {
        group: 'Specs',
        label: 'Longest answer',
        value: m => m.maxOutput,
        best: 'high',
        show: m => (m.maxOutput ? tokens(m.maxOutput) : '—')
    },
    {
        group: 'Specs',
        label: 'Released',
        value: m => m.created,
        best: 'high',
        show: m => `${dateText(m.created)} (${ago(m.created)})`
    },
    {
        group: 'Specs',
        label: 'Knowledge up to',
        value: () => null,
        best: 'none',
        show: m => m.cutoff ?? '—'
    },
    { group: 'Specs', label: 'Takes in', value: () => null, best: 'none', show: m => m.inputModes.join(', ') },
    { group: 'Specs', label: 'Gives out', value: () => null, best: 'none', show: m => m.outputModes.join(', ') },
    yes('Open weights', m => m.open),
    yes('Reasoning', m => m.reasoning),
    yes('Tool calling', m => m.tools),
    yes('Structured output', m => m.structured),
    {
        group: 'Plans',
        label: 'Included in a plan',
        value: () => null,
        best: 'none',
        show: m =>
            plansFor(m)
                .map(p => `${p.label} ${p.price}`)
                .join(', ') || '—'
    }
];

export function mountCompare(root: HTMLElement, hub: Hub, onRemove: () => void): { refresh: () => void } {
    const render = (): void => {
        const models = hub.pins.flatMap(id => hub.all.find(m => m.id === id) ?? []);
        if (models.length === 0) {
            root.replaceChildren(
                node(
                    'section',
                    'am-section',
                    node('h2', 'am-title', 'Compare models'),
                    node(
                        'p',
                        'am-empty',
                        'Press “+ Compare” on any model, in any tab, and it shows up here side by side.'
                    )
                )
            );
            return;
        }

        const metrics = [...scoreMetrics(hub, models), ...OTHER].filter(
            metric => metric.best === 'none' || models.some(m => metric.value(m) !== null)
        );
        // Models that have no score in a row cannot win it; the groups keep the order they first appear in
        const groups = [...new Set(metrics.map(metric => metric.group))];

        const rows = groups.flatMap(group => {
            const heading = node('th', undefined, group);
            heading.colSpan = models.length + 1;
            return [
                node('tr', 'am-group', heading),
                ...metrics
                    .filter(metric => metric.group === group)
                    .map(metric => {
                        const values = models.map(metric.value);
                        const present = values.filter((v): v is number => v !== null);
                        const winner =
                            metric.best === 'none' || present.length < 2
                                ? undefined
                                : metric.best === 'high'
                                  ? Math.max(...present)
                                  : Math.min(...present);
                        // A row where everyone ties has no winner
                        const tied = present.every(v => v === winner);
                        return node(
                            'tr',
                            undefined,
                            node('th', undefined, metric.label),
                            ...models.map((m, i) =>
                                node(
                                    'td',
                                    !tied && winner !== undefined && values[i] === winner ? 'am-win' : undefined,
                                    metric.show(m)
                                )
                            )
                        );
                    })
            ];
        });

        const remove = (m: Model): HTMLButtonElement => {
            const made = el('button', 'am-pin on', '✕ Remove');
            made.type = 'button';
            made.addEventListener('click', () => {
                hub.togglePin(m.id);
                onRemove();
                render();
            });
            return made;
        };

        root.replaceChildren(
            node(
                'section',
                'am-section',
                node('h2', 'am-title', 'Compare models'),
                node(
                    'p',
                    'am-sub',
                    'Every score the models have, with their place among all tested models. The best value in each row is highlighted, and rows where all models tie are left plain.'
                ),
                node(
                    'div',
                    'am-compare',
                    node(
                        'table',
                        undefined,
                        node(
                            'thead',
                            undefined,
                            node(
                                'tr',
                                undefined,
                                node('th'),
                                ...models.map(m =>
                                    node(
                                        'th',
                                        undefined,
                                        node('strong', undefined, m.name),
                                        node('small', undefined, m.vendor),
                                        remove(m),
                                        link(modelUrl(m), 'Open ↗')
                                    )
                                )
                            )
                        ),
                        node('tbody', undefined, ...rows)
                    )
                )
            )
        );
    };

    render();
    return { refresh: render };
}
