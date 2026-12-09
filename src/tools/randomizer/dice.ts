import { randRange } from './rng';
import { sfx } from './sound';
import { button, el, stepper, wait } from './ui';

const TYPES = [4, 6, 8, 10, 12, 20, 100] as const;
type Mode = 'sum' | 'adv' | 'dis';

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** Cube rotation (x, y degrees) that brings each value to the front. */
const FACE_ROT: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const FACE_CLASS: Record<number, string> = { 1: 'f-front', 6: 'f-back', 3: 'f-right', 4: 'f-left', 2: 'f-top', 5: 'f-bottom' };
const SHAPES: Record<number, string> = {
    4: '50,6 94,88 6,88',
    6: '10,10 90,10 90,90 10,90',
    8: '50,4 92,50 50,96 8,50',
    10: '50,4 92,38 78,92 22,92 8,38',
    12: '50,4 90,32 76,86 24,86 10,32',
    20: '50,3 90,26 90,74 50,97 10,74 10,26',
    100: '50,4 80,14 96,42 90,76 62,96 32,94 8,70 6,36 26,12'
};

interface Die {
    root: HTMLElement;
    cube: HTMLElement | null;
    label: HTMLElement | null;
    ax: number;
    ay: number;
}

function buildCube(): { root: HTMLElement; cube: HTMLElement } {
    const root = el('div', 'rd-die');
    const cube = el('div', 'rd-cube');
    for (const [value, cls] of Object.entries(FACE_CLASS)) {
        const face = el('div', `rd-face ${cls}`);
        const grid = el('div', 'rd-pips');
        for (let i = 0; i < 9; i++) grid.appendChild(el('i', PIPS[Number(value)].includes(i) ? 'on' : ''));
        face.appendChild(grid);
        cube.appendChild(face);
    }
    root.append(el('div', 'rd-shadow'), cube);
    return { root, cube };
}

function buildPoly(sides: number): { root: HTMLElement; label: HTMLElement } {
    const root = el('div', 'rd-die rd-poly');
    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    const poly = document.createElementNS(svgNs, 'polygon');
    poly.setAttribute('points', SHAPES[sides]);
    svg.appendChild(poly);
    const label = el('span', 'rd-poly-num font-mono', '?');
    const spin = el('div', 'rd-poly-body');
    spin.append(svg, label);
    root.append(el('div', 'rd-shadow'), spin);
    return { root, label };
}

export function mountDice(host: HTMLElement): void {
    let sides = 6;
    let mode: Mode = 'sum';
    let rolling = false;
    const history: string[] = [];

    const controls = el('div', 'rd-card rd-controls');
    const typeRow = el('div', 'rd-chips');
    const typeBtns = TYPES.map(t => {
        const b = button(`d${t}`, 'rd-chip', () => {
            sides = t;
            typeBtns.forEach(x => x.classList.toggle('active', x === b));
            build();
        });
        if (t === sides) b.classList.add('active');
        typeRow.appendChild(b);
        return b;
    });
    const row = el('div', 'rd-row');
    const count = stepper(row, 'Dice', 1, 8, 2, () => build());
    const mod = stepper(row, 'Modifier', -20, 20, 0, () => undefined);
    const modeSel = el('select', 'select-studio');
    modeSel.setAttribute('aria-label', 'Roll mode');
    modeSel.innerHTML = '<option value="sum">Add up</option><option value="adv">Advantage (best of 2)</option><option value="dis">Disadvantage (worst of 2)</option>';
    modeSel.addEventListener('change', () => {
        mode = modeSel.value === 'adv' ? 'adv' : modeSel.value === 'dis' ? 'dis' : 'sum';
        build();
    });
    row.appendChild(modeSel);
    controls.append(typeRow, row);

    const table = el('div', 'rd-card rd-table');
    const tray = el('div', 'rd-tray');
    const total = el('div', 'rd-total font-mono', '—');
    const detail = el('div', 'rd-detail');
    const rollBtn = button('Roll the dice', 'btn-action-primary rd-big', () => void roll());
    table.append(tray, total, detail, rollBtn);

    const histCard = el('div', 'rd-card');
    const histHead = el('div', 'rd-bar');
    histHead.append(el('span', 'rd-label-top', 'HISTORY'), button('Clear', 'btn-action-pill', () => {
        history.length = 0;
        renderHistory();
    }));
    const histList = el('ol', 'rd-history');
    histCard.append(histHead, histList);

    host.append(controls, table, histCard);

    let dice: Die[] = [];
    function build(): void {
        const n = mode === 'sum' ? count.get() : 2;
        dice = Array.from({ length: n }, () => {
            if (sides === 6) {
                const c = buildCube();
                c.cube.style.transform = 'rotateX(-24deg) rotateY(32deg)';
                return { root: c.root, cube: c.cube, label: null, ax: -24, ay: 32 };
            }
            const p = buildPoly(sides);
            return { root: p.root, cube: null, label: p.label, ax: 0, ay: 0 };
        });
        tray.replaceChildren(...dice.map(d => d.root));
        total.textContent = '—';
        detail.textContent = mode === 'sum' ? '' : mode === 'adv' ? 'Two dice are rolled; the higher one counts.' : 'Two dice are rolled; the lower one counts.';
    }

    function renderHistory(): void {
        histList.replaceChildren(...(history.length ? history.map(h => el('li', 'font-mono', h)) : [el('li', 'rd-muted', 'Your rolls show up here.')]));
    }

    async function roll(): Promise<void> {
        if (rolling) return;
        rolling = true;
        rollBtn.disabled = true;
        sfx.prime();
        const values = dice.map(() => randRange(1, sides));
        sfx.rattle();
        tray.classList.add('is-rolling');
        dice.forEach((d, i) => {
            d.root.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
            d.root.style.setProperty('--delay', `${i * 60}ms`);
            if (d.cube) {
                const [fx, fy] = FACE_ROT[values[i]];
                const spinsX = 2 + Math.floor(Math.random() * 3);
                const spinsY = 2 + Math.floor(Math.random() * 3);
                d.ax = Math.ceil(d.ax / 360) * 360 + spinsX * 360 + fx;
                d.ay = Math.ceil(d.ay / 360) * 360 + spinsY * 360 + fy;
                d.cube.style.transitionDelay = `${i * 60}ms`;
                d.cube.style.transform = `rotateX(${d.ax}deg) rotateY(${d.ay}deg)`;
            } else if (d.label) {
                const label = d.label;
                const timer = window.setInterval(() => {
                    label.textContent = String(randRange(1, sides));
                }, 70);
                window.setTimeout(() => {
                    window.clearInterval(timer);
                    label.textContent = String(values[i]);
                }, 1000 + i * 60);
            }
        });
        await wait(1250 + dice.length * 60);
        tray.classList.remove('is-rolling');
        sfx.thud();
        const m = mod.get();
        let base: number;
        let text: string;
        if (mode === 'sum') {
            base = values.reduce((a, b) => a + b, 0);
            text = values.join(' + ');
        } else {
            base = mode === 'adv' ? Math.max(...values) : Math.min(...values);
            text = `${values.join(', ')} → ${mode === 'adv' ? 'higher' : 'lower'}`;
        }
        const sum = base + m;
        total.textContent = String(sum);
        detail.textContent = `${text}${m ? ` ${m > 0 ? '+' : '−'} ${Math.abs(m)}` : ''}`;
        history.unshift(`${mode === 'sum' ? count.get() : 2}d${sides}${m ? (m > 0 ? `+${m}` : String(m)) : ''}: ${sum}  (${text})`);
        history.splice(12);
        renderHistory();
        rolling = false;
        rollBtn.disabled = false;
    }

    build();
    renderHistory();
}
