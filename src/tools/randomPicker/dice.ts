import { buildPoly, type Poly, type PolyKind } from './polyhedra';
import { randInt, randRange } from './rng';
import { sfx } from './sound';
import { button, el, stepper, wait } from './ui';

const TYPES = [4, 6, 8, 10, 12, 20, 100] as const;
type Mode = 'sum' | 'adv' | 'dis';

const PIPS: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
};
/** Cube rotation (x, y degrees) that brings each value to the front. */
const FACE_ROT: Record<number, [number, number]> = {
    1: [0, 0],
    6: [0, 180],
    3: [0, -90],
    4: [0, 90],
    2: [-90, 0],
    5: [90, 0]
};
const FACE_CLASS: Record<number, string> = {
    1: 'f-front',
    6: 'f-back',
    3: 'f-right',
    4: 'f-left',
    2: 'f-top',
    5: 'f-bottom'
};

const range = (n: number, from = 1): string[] => Array.from({ length: n }, (_, i) => String(i + from));
const D10_LABELS = range(10, 0);
const TENS_LABELS = Array.from({ length: 10 }, (_, i) => (i === 0 ? '00' : `${i}0`));

/** One physical die: a cube, or a polyhedron with a face lookup. */
interface Part {
    root: HTMLElement;
    cube?: HTMLElement;
    poly?: Poly;
    ax: number;
    ay: number;
}

function buildCube(): Part {
    const root = el('div', 'rp-die');
    const cube = el('div', 'rp-cube');
    for (const [value, cls] of Object.entries(FACE_CLASS)) {
        const face = el('div', `rp-face ${cls}`);
        const grid = el('div', 'rp-pips');
        for (let i = 0; i < 9; i++)
            grid.appendChild(el('i', (PIPS[Number(value)] as number[]).includes(i) ? 'on' : ''));
        face.appendChild(grid);
        cube.appendChild(face);
    }
    cube.style.transform = 'rotateX(-24deg) rotateY(32deg)';
    root.append(el('div', 'rp-shadow'), cube);
    return { root, cube, ax: -24, ay: 32 };
}

function buildPart(kind: PolyKind, labels: string[]): Part {
    const poly = buildPoly(kind, labels);
    poly.body.style.transform = poly.orient[0] as string;
    return { root: poly.root, poly, ax: 0, ay: 0 };
}

/** Parts that make up one rolled die: d100 is a tens die plus a units die, like the real thing. */
function buildGroup(sides: number): Part[] {
    if (sides === 6) return [buildCube()];
    if (sides === 100) return [buildPart('d10', TENS_LABELS), buildPart('d10', D10_LABELS)];
    const kind = `d${sides}` as PolyKind;
    return [buildPart(kind, kind === 'd10' ? range(10) : range(sides))];
}

export function mountDice(host: HTMLElement): void {
    let sides = 6;
    let mode: Mode = 'sum';
    let rolling = false;
    const history: string[] = [];

    const controls = el('div', 'rp-card rp-controls');
    const typeRow = el('div', 'rp-chips');
    const typeBtns = TYPES.map(t => {
        const b = button(`d${t}`, 'rp-chip', () => {
            sides = t;
            typeBtns.forEach(x => x.classList.toggle('active', x === b));
            build();
        });
        if (t === sides) b.classList.add('active');
        typeRow.appendChild(b);
        return b;
    });
    const row = el('div', 'rp-row');
    const count = stepper(row, 'Dice', 1, 8, 2, () => {
        build();
    });
    const mod = stepper(row, 'Modifier', -20, 20, 0, () => undefined);
    const modeSel = el('select', 'select-studio');
    modeSel.setAttribute('aria-label', 'Roll mode');
    modeSel.innerHTML =
        '<option value="sum">Add up</option><option value="adv">Advantage (best of 2)</option><option value="dis">Disadvantage (worst of 2)</option>';
    modeSel.addEventListener('change', () => {
        mode = modeSel.value === 'adv' ? 'adv' : modeSel.value === 'dis' ? 'dis' : 'sum';
        build();
    });
    row.appendChild(modeSel);
    controls.append(typeRow, row);

    const table = el('div', 'rp-card rp-table');
    const tray = el('div', 'rp-tray');
    const total = el('div', 'rp-total font-mono');
    const detail = el('div', 'rp-detail');
    const rollBtn = button('Roll the dice', 'btn-action-primary rp-big', () => void roll());
    table.append(tray, total, detail, rollBtn);

    const histCard = el('div', 'rp-card');
    const histHead = el('div', 'rp-bar');
    histHead.append(
        el('span', 'rp-label-top', 'HISTORY'),
        button('Clear', 'btn-action-pill', () => {
            history.length = 0;
            renderHistory();
        })
    );
    const histList = el('ol', 'rp-history');
    histCard.append(histHead, histList);

    host.append(controls, table, histCard);

    let groups: Part[][] = [];
    function build(): void {
        const n = mode === 'sum' ? count.get() : 2;
        groups = Array.from({ length: n }, () => buildGroup(sides));
        tray.replaceChildren(...groups.flat().map(p => p.root));
        total.textContent = '';
        detail.textContent =
            mode === 'sum'
                ? ''
                : mode === 'adv'
                  ? 'Two dice are rolled; the higher one counts.'
                  : 'Two dice are rolled; the lower one counts.';
    }

    function renderHistory(): void {
        histList.replaceChildren(
            ...(history.length
                ? history.map(h => el('li', 'font-mono', h))
                : [el('li', 'rp-muted', 'Your rolls show up here.')])
        );
    }

    /** Turns a die so that the face for `index` ends up facing the viewer. */
    function settle(part: Part, index: number, delay: number): void {
        part.root.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
        part.root.style.setProperty('--delay', `${delay}ms`);
        if (part.cube) {
            const [fx, fy] = FACE_ROT[index + 1] as [number, number];
            part.ax = Math.ceil(part.ax / 360) * 360 + (2 + randInt(3)) * 360 + fx;
            part.ay = Math.ceil(part.ay / 360) * 360 + (2 + randInt(3)) * 360 + fy;
            part.cube.style.transitionDelay = `${delay}ms`;
            part.cube.style.transform = `rotateX(${part.ax}deg) rotateY(${part.ay}deg)`;
        } else if (part.poly) {
            const axis = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
            const norm = Math.hypot(axis[0] as number, axis[1] as number, axis[2] as number) || 1;
            part.poly.spinner.style.setProperty('--ax', ((axis[0] as number) / norm).toFixed(3));
            part.poly.spinner.style.setProperty('--ay', ((axis[1] as number) / norm).toFixed(3));
            part.poly.spinner.style.setProperty('--az', ((axis[2] as number) / norm).toFixed(3));
            part.poly.spinner.style.setProperty('--turns', `${(2 + randInt(2)) * 360 + 100 + randInt(160)}deg`);
            part.poly.body.style.transform = part.poly.orient[index] as string;
        }
    }

    async function roll(): Promise<void> {
        if (rolling) return;
        rolling = true;
        rollBtn.disabled = true;
        sfx.prime();
        const values = groups.map(() => randRange(1, sides));
        sfx.rattle();
        // Restart the CSS animation so every roll replays it.
        tray.classList.remove('is-rolling');
        tray.getBoundingClientRect();
        tray.classList.add('is-rolling');
        groups.forEach((g, i) => {
            const v = values[i] as number;
            if (sides === 100) {
                const tens = v === 100 ? 0 : Math.floor(v / 10);
                const ones = v === 100 ? 0 : v % 10;
                settle(g[0] as Part, tens, i * 60);
                settle(g[1] as Part, ones, i * 60 + 30);
            } else {
                settle(g[0] as Part, v - 1, i * 60);
            }
        });
        await wait(1300 + groups.length * 60);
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
        history.unshift(
            `${mode === 'sum' ? count.get() : 2}d${sides}${m ? (m > 0 ? `+${m}` : String(m)) : ''}: ${sum}  (${text})`
        );
        history.splice(12);
        renderHistory();
        rolling = false;
        rollBtn.disabled = false;
    }

    build();
    renderHistory();
}
