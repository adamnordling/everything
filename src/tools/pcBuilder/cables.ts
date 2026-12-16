import { keepFocus } from '../../core/dom';
import { SLOTS, type Slot } from './data';
import type { Build } from './check';
import { CASE, box } from './preview';

/**
 * The cables in the 3D drawing. A click takes one step: out of the box and hanging loose, then plugged in where it
 * belongs, then put away again. Each is a curve drawn as short flat pieces, so it turns with the case.
 */

type Point = [number, number, number];
/** The three points after the start that shape the curve. */
type Shape = [Point, Point, Point];
type State = 'off' | 'loose' | 'in';

interface Cable {
    id: string;
    name: string;
    from: Point;
    to: Point;
    color: string;
    thick: number;
    needs: Slot[];
    /** The computer does not start without it. */
    required?: boolean;
    /** It comes from outside the case. */
    outside?: boolean;
    info: string;
}

const PIECES = 16;
const TIME = 650;

function cablesFor(b: Build): Cable[] {
    const psuFront = 8 + (b.psu?.id === 'cx650' ? 125 : 150);
    const boardEnd = 34 + (b.board?.size === 'mATX' ? 244 : 305);
    const gpu = 14 + (b.gpu?.length ?? 240) * 0.72;
    const psuOut: Point = [psuFront, CASE.h - 60, 110];
    return [
        {
            id: 'mains',
            name: 'Wall power cord',
            from: [-92, CASE.h - 40, 110],
            to: [8, CASE.h - 55, 110],
            color: '#8b93a7',
            thick: 9,
            needs: ['psu'],
            required: true,
            outside: true,
            info: 'Wall socket to the back of the power supply. Comes with the power supply.'
        },
        {
            id: 'atx',
            name: '24-pin motherboard',
            from: psuOut,
            to: [262, 130, 18],
            color: '#38bdf8',
            thick: 12,
            needs: ['psu', 'board'],
            required: true,
            info: 'The widest cable, power supply to the right edge of the motherboard. Comes with the power supply.'
        },
        {
            id: 'eps',
            name: '8-pin CPU power',
            from: psuOut,
            to: [56, 40, 18],
            color: '#fbbf24',
            thick: 8,
            needs: ['psu', 'board'],
            required: true,
            info: 'Power supply to the top left corner of the board, marked CPU. Comes with the power supply. Do not mix it up with the graphics cable.'
        },
        {
            id: 'pcie',
            name: 'Graphics power',
            from: psuOut,
            to: [gpu, 240, 126],
            color: '#fb7185',
            thick: 9,
            needs: ['psu', 'gpu'],
            required: true,
            info: 'Power supply to the graphics card: 6+2 pin or 12V-2x6, depending on the card. Comes with the power supply, sometimes as an adapter in the card box.'
        },
        {
            id: 'front',
            name: 'Front panel wires',
            from: [CASE.w - 14, 22, 110],
            to: [226, boardEnd - 8, 18],
            color: '#e2e8f0',
            thick: 4,
            needs: ['case', 'board'],
            required: true,
            info: 'Power button, USB and audio from the case to the bottom and side of the board. Built into the case. The board manual shows which pin is which.'
        },
        {
            id: 'cpufan',
            name: 'Cooler fan',
            from: [184, 110, 100],
            to: [190, 42, 18],
            color: '#34d399',
            thick: 4,
            needs: ['cooler', 'board'],
            required: true,
            info: 'The fan on the processor cooler, into the pins marked CPU_FAN. Attached to the fan.'
        },
        {
            id: 'casefan',
            name: 'Case fans',
            from: [CASE.w - 40, 130, 110],
            to: [256, 66, 18],
            color: '#a5b4fc',
            thick: 4,
            needs: ['case', 'board'],
            info: 'Case fans into the pins marked SYS_FAN or CHA_FAN. Attached to the fans.'
        },
        {
            id: 'satadata',
            name: 'SATA data',
            from: [260, Math.min(300, boardEnd - 20), 18],
            to: [316, 298, 24],
            color: '#f97316',
            thick: 6,
            needs: ['board'],
            info: 'Only for an extra 2.5″ or 3.5″ drive, drawn here as an example. M.2 drives like the ones in this list need no cable. Usually comes with the motherboard.'
        },
        {
            id: 'satapower',
            name: 'SATA power',
            from: psuOut,
            to: [352, 340, 24],
            color: '#c084fc',
            thick: 7,
            needs: ['psu'],
            info: 'Powers the extra SATA drive. Comes with the power supply.'
        },
        {
            id: 'display',
            name: 'Screen cable',
            from: [-92, 190, 70],
            to: [14, 262, 70],
            color: '#60a5fa',
            thick: 7,
            needs: ['gpu'],
            outside: true,
            info: 'DisplayPort or HDMI from the graphics card, not the motherboard, to your screen. Usually comes with the screen.'
        },
        {
            id: 'lan',
            name: 'Network cable',
            from: [-92, 50, 50],
            to: [22, 70, 16],
            color: '#2dd4bf',
            thick: 6,
            needs: ['board'],
            outside: true,
            info: 'Ethernet from your router to the back of the board. Not included; not needed if you use Wi-Fi.'
        }
    ];
}

/** Where a cable runs in each state. */
function shapeOf(c: Cable, state: State, place: number): Shape {
    const [fx, fy, fz] = c.from;
    const [tx, ty, tz] = c.to;
    if (state === 'off') return [c.from, c.from, c.from];
    if (state === 'in') {
        return c.outside
            ? [[fx + 10, fy + 70, fz], [tx - 70, ty + 40, tz], c.to]
            : [[fx + 30, fy, fz + 70], [tx, ty, tz + 80], c.to];
    }
    // Loose: an outside cable dangles by its port, an inside one is pulled out over the open side
    if (c.outside)
        return [
            [fx + 10, fy + 70, fz],
            [tx - 80, ty, tz + 60],
            [tx - 40, ty + 80, tz + 70]
        ];
    const x = 60 + place * 46;
    const y = 250 + (place % 2) * 70;
    return [
        [fx, fy, CASE.d + 60],
        [x, y - 130, CASE.d + 120],
        [x, y, CASE.d + 70]
    ];
}

function bezier(from: Point, shape: Shape, t: number): Point {
    const u = 1 - t;
    const at = (i: 0 | 1 | 2): number =>
        u * u * u * from[i] + 3 * u * u * t * shape[0][i] + 3 * u * t * t * shape[1][i] + t * t * t * shape[2][i];
    return [at(0), at(1), at(2)];
}

const move = ([x, y, z]: Point): string => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(z - CASE.d / 2).toFixed(1)}px)`;

interface Live {
    state: State;
    shape: Shape;
    node?: HTMLElement | undefined;
    frame?: number | undefined;
}

export interface Cables {
    step: (id: string) => void;
    setAll: (state: 'off' | 'in') => void;
    /** Redraws after the parts have changed. */
    sync: (build: Build) => void;
    /** Names of the cables still needed before it can start. */
    unplugged: () => string[];
}

export function createCables(layer: HTMLElement, chips: HTMLElement, info: HTMLElement, changed: () => void): Cables {
    let build: Build = {};
    const live = new Map<string, Live>();
    const liveOf = (c: Cable): Live => {
        let found = live.get(c.id);
        if (!found) {
            found = { state: 'off', shape: shapeOf(c, 'off', 0) };
            live.set(c.id, found);
        }
        return found;
    };
    const ready = (c: Cable): boolean => c.needs.every(slot => build[slot]);

    // The wall socket, and whatever else a cable needs at its far end
    const things = document.createElement('div');
    things.className = 'pc-layer';
    layer.append(things);
    function drawThings(): void {
        const used = (id: string): boolean => (live.get(id)?.state ?? 'off') !== 'off';
        const thing = (x: number, y: number, z: number, w: number, h: number, d: number, text: string): string =>
            box({ x, y, z, w, h, d }, 'pc-black', { near: ['', `<span class="pc-brand">${text}</span>`] });
        things.innerHTML =
            thing(-132, CASE.h - 70, 85, 42, 62, 50, '⏻<br>Wall') +
            (used('display') ? thing(-140, 160, 40, 48, 60, 60, 'Screen') : '') +
            (used('lan') ? thing(-140, 28, 26, 48, 44, 48, 'Router') : '') +
            (used('satadata') || used('satapower') ? thing(300, 296, 8, 70, 56, 16, 'SATA<br>drive') : '');
    }

    function paint(c: Cable, item: Live): void {
        const { node } = item;
        if (!node) return;
        const pieces = node.children;
        let start = c.from;
        for (let i = 0; i < PIECES; i++) {
            const end = bezier(c.from, item.shape, (i + 1) / PIECES);
            const [dx, dy, dz] = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
            const length = Math.hypot(dx, dy, dz);
            const turn = `rotateY(${Math.atan2(-dz, dx).toFixed(3)}rad) rotateZ(${Math.atan2(dy, Math.hypot(dx, dz)).toFixed(3)}rad)`;
            // Two crossed strips, so that it has some thickness from every side
            for (const half of [0, 1]) {
                const piece = pieces[i * 2 + half] as HTMLElement;
                piece.style.width = `${(length + 2).toFixed(1)}px`;
                piece.style.transform = `${move(start)} ${turn}${half ? ' rotateX(90deg)' : ''}`;
            }
            start = end;
        }
        const plug = pieces[PIECES * 2] as HTMLElement;
        plug.style.transform = move(start);
    }

    function mount(c: Cable, item: Live): void {
        if (item.node) return;
        const node = document.createElement('div');
        node.className = 'pc-layer pc-cable';
        node.style.setProperty('--wire', c.color);
        node.style.setProperty('--thick', `${String(c.thick)}px`);
        const side = String(c.thick + 8);
        node.innerHTML =
            '<i class="pc-wire"></i>'.repeat(PIECES * 2) +
            `<div class="pc-plug" data-cable="${c.id}" title="${c.name}" style="--side:${side}px"><i></i><i></i><i></i></div>`;
        layer.append(node);
        item.node = node;
    }

    function go(c: Cable, state: State, place: number, instant = false): void {
        const item = liveOf(c);
        if (item.frame !== undefined) cancelAnimationFrame(item.frame);
        item.frame = undefined;
        const from = item.shape;
        const to = shapeOf(c, state, place);
        item.state = state;
        if (state !== 'off') mount(c, item);
        item.node?.classList.toggle('is-loose', state === 'loose');
        const finish = (): void => {
            item.shape = to;
            if (item.state === 'off') {
                item.node?.remove();
                item.node = undefined;
            } else paint(c, item);
        };
        if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            finish();
            return;
        }
        const began = performance.now();
        const tick = (now: number): void => {
            const t = Math.min(1, (now - began) / TIME);
            const eased = 1 - (1 - t) ** 3;
            const mix = (i: 0 | 1 | 2): Point => [
                from[i][0] + (to[i][0] - from[i][0]) * eased,
                from[i][1] + (to[i][1] - from[i][1]) * eased,
                from[i][2] + (to[i][2] - from[i][2]) * eased
            ];
            item.shape = [mix(0), mix(1), mix(2)];
            paint(c, item);
            if (t < 1) item.frame = requestAnimationFrame(tick);
            else finish();
        };
        item.frame = requestAnimationFrame(tick);
    }

    function drawChips(): void {
        const marks: Record<State, string> = { off: '○', loose: '◐ plug in', in: '✓' };
        keepFocus(chips, () => {
            chips.innerHTML = cablesFor(build)
                .map(c => {
                    const { state } = liveOf(c);
                    const needs = c.needs.filter(slot => !build[slot]).map(slot => SLOTS[slot].toLowerCase());
                    const why = needs.length ? ` disabled title="Pick the ${needs.join(' and ')} first"` : '';
                    return `<button type="button" class="pc-chip-btn is-${state}" style="--wire:${c.color}" data-key="cable:${c.id}" data-cable="${c.id}"${why}>${c.name} <b>${marks[state]}</b></button>`;
                })
                .join('');
        });
    }

    const refresh = (): void => {
        drawThings();
        drawChips();
        changed();
    };

    return {
        step(id) {
            const all = cablesFor(build);
            const place = all.findIndex(c => c.id === id);
            const c = all[place];
            if (!c || !ready(c)) return;
            const next: Record<State, State> = { off: 'loose', loose: 'in', in: 'off' };
            const state = next[liveOf(c).state];
            go(c, state, place);
            info.textContent = `${c.name}: ${c.info}${state === 'loose' ? ' Click again to plug it in.' : ''}`;
            refresh();
        },
        setAll(state) {
            cablesFor(build).forEach((c, place) => {
                // The SATA pair is for a drive this build does not have
                if (ready(c) && !(state === 'in' && c.id.startsWith('sata'))) go(c, state, place);
            });
            info.textContent = '';
            refresh();
        },
        sync(next) {
            build = next;
            cablesFor(build).forEach((c, place) => {
                go(c, ready(c) ? liveOf(c).state : 'off', place, true);
            });
            drawThings();
            drawChips();
        },
        unplugged: () =>
            cablesFor(build)
                .filter(c => c.required && c.needs.every(slot => build[slot]) && liveOf(c).state !== 'in')
                .map(c => c.name.toLowerCase())
    };
}
