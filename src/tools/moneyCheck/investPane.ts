import { el, req } from '../../core/dom';
import { faq, numbered, points } from './earnPane';
import {
    ACCOUNTS,
    BANKS,
    CAREFUL,
    FUNDS,
    BASICS,
    FUND_PICK,
    GLOSSARY,
    ORDER,
    PICKS,
    TRANSFER,
    TWO_BANKS,
    type BankType,
    type Term
} from './invest';

function bank(b: BankType): HTMLElement {
    const item = el('li', 'mc-bank');
    item.append(
        el('strong', undefined, b.name),
        el('small', undefined, b.examples),
        el('p', 'mc-bank-what', b.what),
        el('p', undefined, b.bestFor),
        el('p', 'mc-bank-watch', `Watch out: ${b.watchOut}`)
    );
    return item;
}

function term(t: Term): HTMLElement {
    const item = el('li', 'mc-bank');
    item.append(el('strong', undefined, t.term), el('p', 'mc-bank-what', t.is), el('small', undefined, t.example));
    return item;
}

export function initInvest(root: HTMLElement): void {
    const pane = req('[data-pane="invest"]', root);
    req('#mc-order', pane).replaceChildren(numbered(ORDER));
    req('#mc-terms', pane).replaceChildren(...GLOSSARY.map(term));
    req('#mc-basics', pane).replaceChildren(...BASICS.map(faq));
    req('#mc-banks', pane).replaceChildren(...BANKS.map(bank));
    req('#mc-picks', pane).replaceChildren(...PICKS.map(faq));
    req('#mc-twobanks', pane).replaceChildren(...TWO_BANKS.map(faq));
    req('#mc-transfer', pane).replaceChildren(numbered(TRANSFER));
    req('#mc-accounts', pane).replaceChildren(...ACCOUNTS.map(faq));
    req('#mc-funds', pane).replaceChildren(...FUNDS.map(faq));
    req('#mc-fundpick', pane).replaceChildren(...FUND_PICK.map(faq));
    req('#mc-careful', pane).replaceChildren(points('ul', CAREFUL));

    const tabs = pane.querySelectorAll<HTMLButtonElement>('#mc-subtabs button');
    const pages = pane.querySelectorAll<HTMLElement>('.mc-pane[data-sub]');
    const show = (name: string | undefined): void => {
        tabs.forEach(b => b.classList.toggle('active', b.dataset['sub'] === name));
        pages.forEach(p => {
            p.hidden = p.dataset['sub'] !== name;
        });
    };
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            show(b.dataset['sub']);
        });
    });
    show('start');
}
