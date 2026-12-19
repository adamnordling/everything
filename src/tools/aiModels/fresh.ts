/** The newest models on the list, tested or not. */

import type { Model } from './data';
import { ago, priceText, score } from './insights';
import { modelUrl, node, type Hub } from './ui';

const SHOWN = 30;

const priceLine = (m: Model): string =>
    m.free ? 'Free' : `${priceText(m, m.input)} in · ${priceText(m, m.output)} out per 1M`;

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

export function mountFresh(root: HTMLElement, hub: Hub): { refresh: () => void } {
    const newest = [...hub.list].sort((a, b) => b.created - a.created).slice(0, SHOWN);
    root.append(
        node(
            'section',
            'am-section',
            node('h2', 'am-title', 'Just released'),
            node('p', 'am-sub', 'The newest models on the list, tested or not.'),
            node('div', 'am-news', ...newest.map(newsRow))
        )
    );
    return { refresh: () => undefined };
}
