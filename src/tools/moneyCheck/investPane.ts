import { el, req } from '../../core/dom';
import { faq, numbered, points } from './earnPane';
import { ACCOUNTS, BANKS, CAREFUL, FUNDS, ORDER, PICKS, type BankType } from './invest';

function bank(b: BankType): HTMLElement {
    const item = el('li', 'mc-bank');
    item.append(
        el('strong', undefined, b.name),
        el('small', undefined, b.examples),
        el('p', undefined, b.bestFor),
        el('p', 'mc-bank-watch', `Watch out: ${b.watchOut}`)
    );
    return item;
}

export function initInvest(root: HTMLElement): void {
    const pane = req('[data-pane="invest"]', root);
    req('#mc-order', pane).replaceChildren(numbered(ORDER));
    req('#mc-banks', pane).replaceChildren(...BANKS.map(bank));
    req('#mc-picks', pane).replaceChildren(...PICKS.map(faq));
    req('#mc-accounts', pane).replaceChildren(...ACCOUNTS.map(faq));
    req('#mc-funds', pane).replaceChildren(...FUNDS.map(faq));
    req('#mc-careful', pane).replaceChildren(points('ul', CAREFUL));
}
