import { randInt } from './rng';
import { sfx } from './sound';
import { button, el, stepper, wait } from './ui';

const face = (side: 'Heads' | 'Tails', art: string): string =>
    `<svg viewBox="0 0 100 100" aria-label="${side}"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="0.1 5.4" stroke-linecap="round"></circle><circle cx="50" cy="50" r="37" fill="none" stroke="currentColor" stroke-width="1.2"></circle><g fill="currentColor" transform="translate(17 12) scale(0.66)">${art}</g><text x="50" y="79" fill="currentColor" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="2">${side.toUpperCase()}</text></svg>`;
const HEADS_ART = face(
    'Heads',
    '<path d="M27 63 L31 36 L42 49 L50 31 L58 49 L69 36 L73 63 Z"></path><rect x="27" y="66" width="46" height="6" rx="2"></rect><circle cx="31" cy="34" r="2.6"></circle><circle cx="50" cy="29" r="2.6"></circle><circle cx="69" cy="34" r="2.6"></circle>'
);
const TAILS_ART = face(
    'Tails',
    '<polygon points="50,24 57,42 76,43 61,55 66,73 50,63 34,73 39,55 24,43 43,42"></polygon>'
);
/** Resting angle that shows the coin's edge, then the flip itself. */
const pose = (angle: number): string => `rotateY(-24deg) rotateX(${angle}deg)`;

export function mountCoin(host: HTMLElement): void {
    const card = el('div', 'rp-card rp-table');
    const tray = el('div', 'rp-tray rp-coins');
    const detail = el('div', 'rp-detail');
    const stats = el('div', 'rp-stats');
    const controls = el('div', 'rp-row');
    const count = stepper(controls, 'Coins', 1, 6, 1, () => {
        build();
    });
    const flipBtn = button('Flip', 'btn-action-primary rp-big', () => void flip());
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
            const root = el('div', 'rp-coin');
            const body = el('div', 'rp-coin-body');
            // Stacked discs give the coin a real milled edge when it is seen side-on.
            for (let k = -6; k <= 6; k++) {
                const slice = el('div', 'rp-coin-slice');
                slice.style.transform = `translateZ(${k}px)`;
                body.appendChild(slice);
            }
            const heads = el('div', 'rp-coin-face rp-heads');
            heads.innerHTML = HEADS_ART;
            const tails = el('div', 'rp-coin-face rp-tails');
            tails.innerHTML = TAILS_ART;
            body.append(heads, tails);
            body.style.transform = pose(0);
            root.append(el('div', 'rp-shadow'), body);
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
            const turns = 8 + randInt(4);
            c.angle = Math.ceil(c.angle / 360) * 360 + turns * 360 + (results[i] === 'Heads' ? 0 : 180);
            c.body.style.transitionDelay = `${i * 70}ms`;
            c.body.style.transform = pose(c.angle);
        });
        await wait(2000 + coins.length * 70);
        tray.classList.remove('is-rolling');
        sfx.thud();
        for (const r of results) {
            if (r === 'Heads') heads++;
            else tails++;
            streak = streak.side === r ? { side: r, n: streak.n + 1 } : { side: r, n: 1 };
        }
        detail.textContent =
            results.length === 1
                ? (results[0] as string)
                : `${results.filter(r => r === 'Heads').length} heads, ${results.filter(r => r === 'Tails').length} tails`;
        renderStats();
        flipping = false;
        flipBtn.disabled = false;
    }

    build();
}
