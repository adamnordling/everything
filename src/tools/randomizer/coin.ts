import { randInt } from './rng';
import { sfx } from './sound';
import { button, el, stepper, wait } from './ui';

const RING =
    '<circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="2.5"></circle><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1.6 3.6" stroke-linecap="round"></circle>';
const HEADS_ART = `<svg viewBox="0 0 100 100" aria-label="Heads">${RING}<path d="M27 63 L31 36 L42 49 L50 31 L58 49 L69 36 L73 63 Z" fill="currentColor" opacity="0.9"></path><rect x="27" y="66" width="46" height="6" rx="2" fill="currentColor" opacity="0.9"></rect><circle cx="31" cy="34" r="2.6" fill="currentColor"></circle><circle cx="50" cy="29" r="2.6" fill="currentColor"></circle><circle cx="69" cy="34" r="2.6" fill="currentColor"></circle></svg>`;
const TAILS_ART = `<svg viewBox="0 0 100 100" aria-label="Tails">${RING}<polygon points="50,24 57,42 76,43 61,55 66,73 50,63 34,73 39,55 24,43 43,42" fill="currentColor" opacity="0.9"></polygon></svg>`;

export function mountCoin(host: HTMLElement): void {
    const card = el('div', 'rd-card rd-table');
    const tray = el('div', 'rd-tray rd-coins');
    const detail = el('div', 'rd-detail');
    const stats = el('div', 'rd-stats');
    const controls = el('div', 'rd-row');
    const count = stepper(controls, 'Coins', 1, 6, 1, () => {
        build();
    });
    const flipBtn = button('Flip', 'btn-action-primary rd-big', () => void flip());
    card.append(controls, tray, detail, flipBtn, stats);
    host.appendChild(card);

    interface Coin {
        root: HTMLElement;
        body: HTMLElement;
        angle: number;
    }
    let coins: Coin[] = [];
    let heads = 0;
    let tails = 0;
    let streak = { side: '', n: 0 };
    let flipping = false;

    function build(): void {
        coins = Array.from({ length: count.get() }, () => {
            const root = el('div', 'rd-coin');
            const body = el('div', 'rd-coin-body');
            // Stacked discs give the coin a real milled edge when it is seen side-on.
            for (let k = -5; k <= 5; k++) {
                const slice = el('div', 'rd-coin-slice');
                slice.style.transform = `translateZ(${k}px)`;
                body.appendChild(slice);
            }
            const heads = el('div', 'rd-coin-face rd-heads');
            heads.innerHTML = HEADS_ART;
            const tails = el('div', 'rd-coin-face rd-tails');
            tails.innerHTML = TAILS_ART;
            body.append(heads, tails);
            root.append(el('div', 'rd-shadow'), body);
            return { root, body, angle: 0 };
        });
        tray.replaceChildren(...coins.map(c => c.root));
        detail.textContent = '';
    }

    function renderStats(): void {
        const t = heads + tails;
        stats.textContent =
            t === 0
                ? ''
                : `Heads ${heads} (${Math.round((heads / t) * 100)}%) · Tails ${tails} (${Math.round((tails / t) * 100)}%) · streak ${streak.n} ${streak.side}`;
    }

    async function flip(): Promise<void> {
        if (flipping) return;
        flipping = true;
        flipBtn.disabled = true;
        sfx.prime();
        sfx.flip();
        const results = coins.map(() => (randInt(2) === 0 ? 'Heads' : 'Tails'));
        tray.classList.add('is-rolling');
        coins.forEach((c, i) => {
            const turns = 5 + randInt(4);
            c.angle = Math.ceil(c.angle / 360) * 360 + turns * 360 + (results[i] === 'Heads' ? 0 : 180);
            c.body.style.transitionDelay = `${i * 70}ms`;
            c.body.style.transform = `rotateX(${c.angle}deg)`;
        });
        await wait(1500 + coins.length * 70);
        tray.classList.remove('is-rolling');
        sfx.thud();
        for (const r of results) {
            if (r === 'Heads') heads++;
            else tails++;
            streak = streak.side === r ? { side: r, n: streak.n + 1 } : { side: r, n: 1 };
        }
        detail.textContent =
            results.length === 1
                ? results[0]
                : `${results.filter(r => r === 'Heads').length} heads, ${results.filter(r => r === 'Tails').length} tails`;
        renderStats();
        flipping = false;
        flipBtn.disabled = false;
    }

    build();
}
