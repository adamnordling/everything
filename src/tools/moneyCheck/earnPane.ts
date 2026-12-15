import { el, req } from '../../core/dom';
import { HYPE, METHODS, PROCESS, QUESTIONS, REALITY_LABELS, type Method, type Question, type Step } from './earn';

export const points = (tag: 'ol' | 'ul', texts: readonly string[]): HTMLElement => {
    const list = el(tag);
    list.append(...texts.map(text => el('li', undefined, text)));
    return list;
};

/** Steps in order, each with a number. */
export function numbered(items: readonly Step[]): HTMLElement {
    const list = el('ol', 'mc-process');
    list.append(
        ...items.map(({ title, text }) => {
            const item = el('li');
            item.append(el('strong', undefined, title), el('p', undefined, text));
            return item;
        })
    );
    return list;
}

/** A question that opens to its answer. */
export function faq({ question, answer, url }: Question): HTMLElement {
    const item = el('details', 'mc-faq');
    item.append(el('summary', undefined, question), el('p', undefined, answer));
    if (url) {
        const link = el('a', undefined, 'Read more');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
    }
    return item;
}

function method(m: Method): HTMLElement {
    const item = el('li', `mc-benefit is-${m.reality}`);
    const head = el('div', 'mc-benefit-head');
    head.append(el('span', 'mc-badge', REALITY_LABELS[m.reality]), el('strong', undefined, m.name));
    const more = el('details');
    more.append(
        el('summary', undefined, 'Tools, steps and how you get paid'),
        el('strong', undefined, 'Tools'),
        points('ul', m.tools),
        el('strong', undefined, 'How it works'),
        points('ol', m.howItWorks),
        el('strong', undefined, 'Money into your bank'),
        el('p', undefined, m.payout),
        el('strong', undefined, 'Watch out'),
        points('ul', m.watchOut)
    );
    item.append(
        head,
        el('p', undefined, m.summary),
        el('small', undefined, `Earnings: ${m.earnings}`),
        el('small', undefined, `Cost: ${m.cost}`),
        more
    );
    return item;
}

export function initEarn(root: HTMLElement): void {
    const pane = req('[data-pane="earn"]', root);
    req('#mc-process', pane).replaceChildren(numbered(PROCESS));
    req('#mc-tax', pane).replaceChildren(...QUESTIONS.map(faq));
    const grid = req('#mc-methods', pane);
    grid.append(...METHODS.map(method));
    req('#mc-hype', pane).replaceChildren(...HYPE.map(faq));
}
