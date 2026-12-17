import { keepFocus } from '../../core/dom';
import { SLOTS, type Slot } from './data';
import type { Build } from './check';
import { CASE, boardHeight, box, psuLength } from './preview';

/**
 * The cables in the 3D drawing. Choosing a part plugs its cables in, and each can be hidden or shown again.
 * A cable is a still curve drawn as short flat pieces, so it turns with the case.
 */

type Point = [number, number, number];
/** The three points after the start that shape the curve. */
type Shape = [Point, Point, Point];

interface Cable {
    id: string;
    name: string;
    from: Point;
    to: Point;
    color: string;
    thick: number;
    /** The parts that bring the cable into the build. */
    needs: Slot[];
    /** It comes from outside the case. */
    outside?: boolean;
    /** Shown only when asked for: not every build uses it. */
    extra?: boolean;
    info: string;
}

const PIECES = 10;

function cablesFor(b: Build): Cable[] {
    const psuFront = 8 + psuLength(b);
    const boardEnd = 34 + boardHeight(b);
    const gpu = 14 + (b.gpu?.length ?? 240) * 0.72;
    const psuOut: Point = [psuFront, CASE.h - 60, 110];
    const cables: Cable[] = [
        {
            id: 'mains',
            name: 'Wall power cord',
            from: [-92, CASE.h - 40, 110],
            to: [8, CASE.h - 55, 110],
            color: '#8b93a7',
            thick: 9,
            needs: ['psu'],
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
            needs: ['board'],
            info: 'The widest cable, power supply to the right edge of the motherboard. Comes with the power supply.'
        },
        {
            id: 'eps',
            name: '8-pin CPU power',
            from: psuOut,
            to: [56, 40, 18],
            color: '#fbbf24',
            thick: 8,
            needs: ['board'],
            info: 'Power supply to the top left corner of the board, marked CPU. Comes with the power supply. Do not mix it up with the graphics cable.'
        },
        {
            id: 'pcie',
            name: 'Graphics power',
            from: psuOut,
            to: [gpu, 240, 126],
            color: '#fb7185',
            thick: 9,
            needs: ['gpu'],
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
            extra: !b.ssd?.sata,
            name: 'SATA data',
            from: [260, Math.min(300, boardEnd - 20), 18],
            to: [316, 298, 24],
            color: '#f97316',
            thick: 6,
            needs: ['board'],
            info: 'For a 2.5″ or 3.5″ drive; M.2 drives need no cable. Without such a drive picked, an example one is drawn. Usually comes with the motherboard.'
        },
        {
            id: 'satapower',
            extra: !b.ssd?.sata,
            name: 'SATA power',
            from: psuOut,
            to: [352, 340, 24],
            color: '#c084fc',
            thick: 7,
            needs: ['psu'],
            info: 'Powers the SATA drive. Comes with the power supply.'
        },
        {
            id: 'display',
            extra: true,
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
            extra: true,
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
    // A case without fans has no fan cable until some are bought
    return cables.filter(c => c.id !== 'casefan' || b.case?.fans !== false || b.fans !== undefined);
}

/** The curve from the start of a cable to its plug. */
function shapeOf(c: Cable): Shape {
    const [fx, fy, fz] = c.from;
    const [tx, ty, tz] = c.to;
    return c.outside
        ? [[fx + 10, fy + 70, fz], [tx - 70, ty + 40, tz], c.to]
        : [[fx + 30, fy, fz + 70], [tx, ty, tz + 80], c.to];
}

function bezier(from: Point, shape: Shape, t: number): Point {
    const u = 1 - t;
    const at = (i: 0 | 1 | 2): number =>
        u * u * u * from[i] + 3 * u * u * t * shape[0][i] + 3 * u * t * t * shape[1][i] + t * t * t * shape[2][i];
    return [at(0), at(1), at(2)];
}

const move = ([x, y, z]: Point): string =>
    `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(z - CASE.d / 2).toFixed(1)}px)`;

function drawCable(c: Cable): string {
    const shape = shapeOf(c);
    let start = c.from;
    let pieces = '';
    for (let i = 1; i <= PIECES; i++) {
        const end = bezier(c.from, shape, i / PIECES);
        const [dx, dy, dz] = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
        const turn = `rotateY(${Math.atan2(-dz, dx).toFixed(3)}rad) rotateZ(${Math.atan2(dy, Math.hypot(dx, dz)).toFixed(3)}rad)`;
        const width = (Math.hypot(dx, dy, dz) + 2).toFixed(1);
        // Two crossed strips, so that it has some thickness from every side
        for (const half of ['', ' rotateX(90deg)']) {
            pieces += `<i class="pc-wire" style="width:${width}px;transform:${move(start)} ${turn}${half}"></i>`;
        }
        start = end;
    }
    const side = String(c.thick + 8);
    const plug = `<div class="pc-plug" style="--side:${side}px;transform:${move(c.to)}"><i></i><i></i><i></i></div>`;
    return `<div class="pc-layer" style="--wire:${c.color};--thick:${String(c.thick)}px">${pieces}${plug}</div>`;
}

/** What usually comes in the box with a part, or nothing worth saying. */
export function inTheBox(slot: Slot, b: Build): string {
    const boxes: Record<Slot, string> = {
        cpu: b.cpu?.cooler ? 'a cooler' : '',
        cooler: b.cooler?.radiator
            ? 'the pump, radiator fans, mounting brackets and usually thermal paste'
            : 'the fan with its cable, mounting brackets and usually thermal paste',
        board: `usually 2 SATA data cables and M.2 screws${b.board?.wifi ? ', plus Wi-Fi antennas' : ''}`,
        ram: '',
        gpu: 'normally no cables; some include a power adapter',
        ssd: '',
        psu: 'the wall power cord, 24-pin, CPU, graphics and SATA power cables',
        case: b.case?.fans ? 'front panel wires, fans and screws' : 'front panel wires and screws',
        fans: 'mounting screws; some packs add a splitter or hub'
    };
    return boxes[slot];
}

export interface Cables {
    toggle: (id: string) => void;
    setAll: (on: boolean) => void;
    /** A newly chosen part starts with its cables plugged in again; without a slot, everything does. */
    reset: (slot?: Slot) => void;
    /** Redraws after the parts have changed. */
    sync: (build: Build) => void;
}

export function createCables(layer: HTMLElement, chips: HTMLElement, info: HTMLElement, changed: () => void): Cables {
    let build: Build = {};
    /** The cables switched by hand, on or off; the rest follow the parts. */
    const chosen = new Map<string, boolean>();
    const ready = (c: Cable): boolean => c.needs.every(slot => build[slot]);
    const on = (c: Cable): boolean => ready(c) && (chosen.get(c.id) ?? !c.extra);
    const thing = (x: number, y: number, z: number, w: number, h: number, d: number, text: string): string =>
        box({ x, y, z, w, h, d }, 'pc-black', { near: ['', `<span class="pc-brand">${text}</span>`] });

    function draw(): void {
        const all = cablesFor(build);
        const used = (id: string): boolean => all.some(c => c.id === id && on(c));
        // The wall socket, and whatever else a cable needs at its far end
        layer.innerHTML =
            thing(-132, CASE.h - 70, 85, 42, 62, 50, '⏻<br>Wall') +
            (used('display') ? thing(-140, 160, 40, 48, 60, 60, 'Screen') : '') +
            (used('lan') ? thing(-140, 28, 26, 48, 44, 48, 'Router') : '') +
            (used('satadata') || used('satapower') ? thing(300, 296, 8, 70, 56, 16, 'SATA<br>drive') : '') +
            all.filter(on).map(drawCable).join('');
        keepFocus(chips, () => {
            chips.innerHTML = all
                .map(c => {
                    const needs = c.needs.filter(slot => !build[slot]).map(slot => SLOTS[slot].toLowerCase());
                    const why = needs.length ? ` disabled title="Pick the ${needs.join(' and ')} first"` : '';
                    return `<button type="button" class="pc-chip-btn" style="--wire:${c.color}" aria-pressed="${String(on(c))}" data-key="cable:${c.id}" data-cable="${c.id}"${why}>${c.name}${on(c) ? ' ✓' : ''}</button>`;
                })
                .join('');
        });
    }

    return {
        toggle(id): void {
            const c = cablesFor(build).find(cable => cable.id === id);
            if (!c || !ready(c)) return;
            chosen.set(id, !on(c));
            info.textContent = `${c.name}: ${c.info}`;
            draw();
            changed();
        },
        setAll(value): void {
            for (const c of cablesFor(build)) {
                // Without a SATA drive, that pair of cables is only an example
                if (!(value && c.extra && c.id.startsWith('sata'))) chosen.set(c.id, value);
            }
            info.textContent = '';
            draw();
            changed();
        },
        reset(slot): void {
            for (const c of cablesFor(build)) {
                if (!slot || c.needs.includes(slot)) chosen.delete(c.id);
            }
        },
        sync(next): void {
            build = next;
            draw();
        }
    };
}
