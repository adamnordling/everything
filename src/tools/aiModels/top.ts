/** The first tab: what is new and strong right now, and the best model in each kind of job. */

import { el } from '../../core/dom';
import type { Model } from './data';
import { ago, blended, daysSince, priceText, ranked, reasons, score, tokens, vendorClaim } from './insights';
import { badges, link, modelUrl, node, pinButton, ring, type BoardPreset, type Hub } from './ui';

const WINDOWS = [14, 30, 90] as const;

export const priceLine = (m: Model): string =>
    m.free ? 'Free' : `${priceText(m, m.input)} in · ${priceText(m, m.output)} out per 1M`;

function spotlight(hub: Hub, m: Model): HTMLElement {
    const own = score(m, 'intelligence');
    const why = reasons(m, hub.list, hub.categories);
    const claim = vendorClaim(m);
    const card = node(
        'article',
        'am-spot',
        node(
            'div',
            'am-spot-head',
            node(
                'div',
                undefined,
                node('span', 'am-kicker', `${m.vendor} · ${ago(m.created)}`),
                node('h3', undefined, m.name)
            ),
            own !== null && ring(own, 100, 'index')
        ),
        node('div', 'am-badges', ...badges(m)),
        node(
            'p',
            'am-facts',
            `${priceLine(m)} · ${tokens(m.context)} context`
        ),
        why.length > 0 && node('p', 'am-why-title', 'Why it stands out'),
        why.length > 0 && node('ul', 'am-why', ...why.map(r => node('li', undefined, r.text))),
        claim && node('blockquote', 'am-claim', node('span', undefined, 'The vendor says'), claim),
        node('div', 'am-actions', pinButton(hub, m), link(modelUrl(m), 'Open on OpenRouter ↗'))
    );
    return card;
}

interface Best {
    title: string;
    note: string;
    model: Model | undefined;
    detail: (m: Model) => string;
    preset: BoardPreset;
}

function bests(hub: Hub): Best[] {
    const smart = ranked(hub.list, 'intelligence');
    const leader = smart[0];
    const top = leader ? (score(leader, 'intelligence') ?? 0) : 0;
    const strong = smart.filter(m => (score(m, 'intelligence') ?? 0) >= top * 0.85 && !m.free);
    const cheapStrong = smart.filter(m => (score(m, 'intelligence') ?? 0) >= top * 0.6 && !m.free);
    const byPrice = (a: Model, b: Model): number => blended(a) - blended(b);
    const points =
        (id: string): ((m: Model) => string) =>
        m =>
            `${String(score(m, id) ?? 0)} pts · ${priceLine(m)}`;

    return [
        {
            title: 'Smartest overall',
            note: 'Highest Intelligence Index',
            model: smart[0],
            detail: points('intelligence'),
            preset: { category: 'intelligence' }
        },
        {
            title: 'Best for coding',
            note: 'Highest Coding Index',
            model: ranked(hub.list, 'coding')[0],
            detail: points('coding'),
            preset: { category: 'coding' }
        },
        {
            title: 'Best for agents',
            note: 'Highest Agentic Index',
            model: ranked(hub.list, 'agentic')[0],
            detail: points('agentic'),
            preset: { category: 'agentic' }
        },
        {
            title: 'Best open weights',
            note: 'Smartest model you can run yourself',
            model: ranked(
                hub.list.filter(m => m.open),
                'intelligence'
            )[0],
            detail: points('intelligence'),
            preset: { category: 'intelligence', scope: 'open' }
        },
        {
            title: 'Best free',
            note: 'Smartest model that costs nothing',
            model: ranked(
                hub.list.filter(m => m.free),
                'intelligence'
            )[0],
            detail: points('intelligence'),
            preset: { category: 'intelligence', scope: 'free' }
        },
        {
            title: 'Best value',
            note: 'Cheapest within 15% of the top score',
            model: [...strong].sort(byPrice)[0],
            detail: points('intelligence'),
            preset: { category: 'intelligence', sort: 'value' }
        },
        {
            title: 'Cheapest solid model',
            note: 'Cheapest at 60% of the top score or better',
            model: [...cheapStrong].sort(byPrice)[0],
            detail: points('intelligence'),
            preset: { category: 'intelligence', sort: 'price' }
        },
        {
            title: 'Longest context',
            note: 'Most tokens in one conversation',
            model: [...hub.list].sort((a, b) => b.context - a.context)[0],
            detail: m => `${tokens(m.context)} tokens · ${priceLine(m)}`,
            preset: { sort: 'context' }
        }
    ];
}

function newsRow(m: Model): HTMLElement {
    const own = score(m, 'intelligence');
    const row = node(
        'a',
        'am-news-row',
        node('span', 'am-news-when', ago(m.created)),
        node('strong', undefined, m.name),
        node('span', 'am-news-vendor', m.vendor),
        node('span', 'am-news-price', priceLine(m)),
        node('span', 'am-news-score', own === null ? 'not tested yet' : `${String(own)} pts`)
    );
    row.href = modelUrl(m);
    row.target = '_blank';
    row.rel = 'noopener noreferrer';
    return row;
}

export function mountTop(root: HTMLElement, hub: Hub): { refresh: () => void } {
    let days = 30;

    const render = (): void => {
        const fresh = hub.list.filter(m => daysSince(m.created) <= days);
        const allTested = ranked(fresh, 'intelligence');
        const tested = allTested.slice(0, 6);

        const chips = node(
            'div',
            'am-chips',
            ...WINDOWS.map(w => {
                const chip = el('button', `am-chip${w === days ? ' on' : ''}`, `Last ${String(w)} days`);
                chip.type = 'button';
                chip.addEventListener('click', () => {
                    days = w;
                    render();
                });
                return chip;
            })
        );

        const newest = [...hub.list].sort((a, b) => b.created - a.created).slice(0, 12);

        root.replaceChildren(
            node(
                'section',
                'am-section',
                node(
                    'div',
                    'am-section-head',
                    node(
                        'div',
                        undefined,
                        node('h2', 'am-title', 'New and strong'),
                        node(
                            'p',
                            'am-sub',
                            `${String(fresh.length)} models released in this window, ${String(allTested.length)} of them tested. Best first, with the reasons.`
                        )
                    ),
                    chips
                ),
                tested.length > 0
                    ? node('div', 'am-spot-grid', ...tested.map(m => spotlight(hub, m)))
                    : node('p', 'am-empty', 'No tested model came out in this window. Try a longer one.')
            ),
            node(
                'section',
                'am-section',
                node('h2', 'am-title', 'Best at a glance'),
                node('p', 'am-sub', 'The top model for each kind of job. Click one to see the full list.'),
                node(
                    'div',
                    'am-best-grid',
                    ...bests(hub).flatMap(b => {
                        if (!b.model) return [];
                        const tile = el('button', 'am-best');
                        tile.type = 'button';
                        tile.append(
                            node('span', 'am-kicker', b.title),
                            node('strong', undefined, b.model.name),
                            node('span', 'am-best-vendor', b.model.vendor),
                            node('span', 'am-best-detail', b.detail(b.model)),
                            node('small', undefined, b.note)
                        );
                        tile.addEventListener('click', () => {
                            hub.show('board', b.preset);
                        });
                        return [tile];
                    })
                )
            ),
            node(
                'section',
                'am-section',
                node('h2', 'am-title', 'Just released'),
                node('p', 'am-sub', 'The newest models on the list, tested or not.'),
                node(
                    'div',
                    'am-news',
                    ...newest.map(newsRow)
                )
            )
        );
    };

    render();
    return { refresh: render };
}
