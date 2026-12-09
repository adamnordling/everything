import { shuffle } from './rng';
import { sfx } from './sound';
import { button, el, stepper } from './ui';

const SUITS = ['♠', '♥', '♦', '♣'] as const;
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

interface Card {
    rank: string;
    suit: string;
}

const isRed = (c: Card): boolean => c.suit === '♥' || c.suit === '♦';

function newDeck(jokers: boolean): Card[] {
    const deck: Card[] = SUITS.flatMap(suit => RANKS.map(rank => ({ rank, suit })));
    if (jokers) deck.push({ rank: 'JOKER', suit: '★' }, { rank: 'JOKER', suit: '★' });
    return shuffle(deck);
}

export function mountCards(host: HTMLElement): void {
    const card = el('div', 'rd-card rd-table');
    const controls = el('div', 'rd-row');
    const draw = stepper(controls, 'Draw', 1, 10, 1, () => undefined);
    const jokerWrap = el('label', 'feature-toggle-label');
    const jokerCb = el('input', 'task-check-custom');
    jokerCb.type = 'checkbox';
    jokerWrap.append(jokerCb, el('span', '', 'Include jokers'));
    controls.appendChild(jokerWrap);
    const hand = el('div', 'rd-hand');
    const remaining = el('div', 'rd-detail');
    const actions = el('div', 'rd-row');
    card.append(controls, hand, remaining, actions);
    host.appendChild(card);

    let deck = newDeck(false);
    const faceUp: Card[] = [];

    const view = (c: Card, i: number): HTMLElement => {
        const joker = c.rank === 'JOKER';
        const node = el('div', `rd-card-face${isRed(c) ? ' is-red' : ''}${joker ? ' is-joker' : ''}`);
        node.style.animationDelay = `${i * 90}ms`;
        node.append(
            el('span', 'rd-corner', joker ? '★' : c.rank),
            el('span', 'rd-pip', c.suit),
            el('span', 'rd-corner rd-corner-b', joker ? '★' : c.rank)
        );
        node.setAttribute('aria-label', joker ? 'Joker' : `${c.rank} of ${c.suit}`);
        return node;
    };

    const render = (): void => {
        hand.replaceChildren(
            ...(faceUp.length ? faceUp.map(view) : [el('span', 'rd-muted', 'Draw cards from a shuffled deck.')])
        );
        remaining.textContent = `${deck.length} card${deck.length === 1 ? '' : 's'} left in the deck`;
    };

    actions.append(
        button('Draw', 'btn-action-primary', () => {
            sfx.prime();
            if (deck.length === 0) {
                remaining.textContent = 'The deck is empty. Shuffle to start again.';
                return;
            }
            faceUp.length = 0;
            faceUp.push(...deck.splice(0, draw.get()));
            sfx.click();
            render();
        }),
        button('Shuffle new deck', 'btn-action-pill', () => {
            deck = newDeck(jokerCb.checked);
            faceUp.length = 0;
            sfx.rattle();
            render();
        })
    );
    render();
}
