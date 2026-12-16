import { SLOTS, type Slot } from './data';
import type { Build } from './check';

/**
 * The computer as boxes placed with CSS 3D transforms, about one unit to the millimetre. x runs from the rear of the
 * case to its front, y from the top down and z from the motherboard tray towards the side panel.
 */

/** The size of the case, which the stage scales to fit. */
export const CASE = { w: 440, h: 460, d: 220 };

type Side = 'near' | 'far' | 'front' | 'rear' | 'top' | 'bottom';

interface Box {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
}

const n = (value: number): string => String(Math.round(value * 10) / 10);

/** One flat side of a box; `near` faces the viewer at the start and `front` is the front of the computer. */
function face(side: Side, b: Box, cls: string, inner = '', attrs = ''): string {
    const z = b.z - CASE.d / 2;
    const at: Record<Side, [number, number, number, number, number, string]> = {
        near: [b.x, b.y, z + b.d, b.w, b.h, ''],
        far: [b.x + b.w, b.y, z, b.w, b.h, 'rotateY(180deg)'],
        front: [b.x + b.w, b.y, z + b.d, b.d, b.h, 'rotateY(90deg)'],
        rear: [b.x, b.y, z, b.d, b.h, 'rotateY(-90deg)'],
        top: [b.x, b.y, z, b.w, b.d, 'rotateX(90deg)'],
        bottom: [b.x, b.y + b.h, z + b.d, b.w, b.d, 'rotateX(-90deg)']
    };
    const [x, y, depth, w, h, turn] = at[side];
    return `<div class="pc-face pc-${side} ${cls}" style="width:${n(w)}px;height:${n(h)}px;transform:translate3d(${n(x)}px,${n(y)}px,${n(depth)}px) ${turn}"${attrs}>${inner}</div>`;
}

/** No far side: it lies against the tray or is never looked at, and every face costs drawing time. */
const SIDES: Side[] = ['near', 'front', 'rear', 'top', 'bottom'];

/** A whole box; `extra` adds a class and content to single sides. */
export function box(b: Box, cls: string, extra: Partial<Record<Side, [string, string]>> = {}, attrs = ''): string {
    return SIDES.map(side => face(side, b, `${cls} ${extra[side]?.[0] ?? ''}`, extra[side]?.[1], attrs)).join('');
}

const label = (text: string): string => `<span class="pc-label">${text}</span>`;

/** A round fan; its blades turn when the computer is on. */
const fan = (size: number, rgb = false): string =>
    `<i class="pc-fan${rgb ? ' is-rgb' : ''}" style="width:${n(size)}px;height:${n(size)}px"><i></i></i>`;

/** How many fans each graphics card has, and whether it lights up. */
const CARDS: Record<string, { fans: number; lit?: boolean }> = {
    '5060': { fans: 1 },
    '5060ti': { fans: 2 },
    '9060xt': { fans: 2 },
    '9070xt': { fans: 3, lit: true },
    '5070ti': { fans: 3 },
    '5070': { fans: 2 },
    '5060ti16': { fans: 2 },
    '9070': { fans: 3 },
    '5080': { fans: 3, lit: true },
    '5090': { fans: 3, lit: true }
};

/** How each case is drawn; North XL is bigger and the O11 Mini smaller than the rest. */
const SHELLS: Record<string, { look: string; box: Box }> = {
    h5: { look: 'is-h5', box: { x: 0, y: 0, z: 0, ...CASE } },
    popsilent: { look: 'is-pop', box: { x: 0, y: 0, z: 0, ...CASE } },
    northxl: { look: 'is-north', box: { x: 0, y: -34, z: 0, w: 476, h: CASE.h + 34, d: CASE.d } },
    o11mini: { look: 'is-o11', box: { x: 0, y: 14, z: 0, w: 424, h: CASE.h - 14, d: CASE.d } }
};
const shellOf = (b: Build): { look: string; box: Box } =>
    SHELLS[b.case?.id ?? ''] ?? { look: 'is-empty', box: { x: 0, y: 0, z: 0, ...CASE } };

/** A part's place: its faces when chosen, else a dashed outline. Red when it does not fit. */
function part(slot: Slot, b: Build, bad: Set<Slot>, size: Box, draw: (attrs: string) => string): string {
    const state = bad.has(slot) ? ' is-bad' : '';
    const chosen = b[slot];
    const attrs = ` data-slot="${slot}" title="${SLOTS[slot]}: ${chosen?.name ?? 'empty'}"`;
    if (!chosen) return box(size, 'pc-ghost', { near: ['', label(SLOTS[slot])] }, attrs);
    return draw(`${attrs} data-state="${state.trim()}"`);
}

function motherboard(b: Build, bad: Set<Slot>): string {
    const small = b.board?.size === 'mATX';
    const board: Box = { x: 22, y: 34, z: 8, w: 244, h: small ? 244 : 305, d: 6 };
    return part('board', b, bad, board, attrs => {
        // The heat sinks, sockets and slots printed on and standing off the board
        const chips = `
            <i class="pc-socket" style="left:62px;top:50px;width:66px;height:66px"></i>
            <i class="pc-slotline" style="left:22px;top:196px;width:178px"></i>
            ${small ? '' : '<i class="pc-slotline" style="left:22px;top:250px;width:178px"></i>'}
            <i class="pc-sink" style="left:4px;top:8px;width:36px;height:120px"></i>
            <i class="pc-sink" style="left:46px;top:6px;width:108px;height:26px"></i>
            <i class="pc-sink" style="left:150px;top:${small ? '176' : '210'}px;width:74px;height:56px"></i>
            <span class="pc-brand" style="left:14px;bottom:8px">${b.board?.chipset ?? ''}</span>`;
        return box(board, 'pc-pcb', { near: ['', chips] }, attrs);
    });
}

function cooler(b: Build, bad: Set<Slot>): string {
    if (b.cooler?.radiator) return liquid(b, bad);
    const tall = b.cooler?.height ?? 150;
    const size: Box = { x: 84, y: 66, z: 14, w: 100, h: 120, d: tall };
    if (!b.cooler && b.cpu?.cooler) {
        const stock: Box = { x: 90, y: 90, z: 14, w: 86, h: 86, d: 60 };
        return box(stock, 'pc-black', { near: ['', fan(74)] }, ' data-slot="cooler" title="Included cooler"');
    }
    return part('cooler', b, bad, size, attrs => {
        const white = b.cooler?.id === 'ak400g2';
        const fins = white ? 'pc-fins is-white' : 'pc-fins';
        const cap = `<span class="pc-brand is-centre">${white ? 'DeepCool' : 'Thermalright'}</span>`;
        const side = fan(Math.min(tall, 120) - 6, b.cooler?.rgb);
        if (white) return box(size, fins, { near: ['', cap], front: ['pc-fanside', side] }, attrs);
        // Two finned towers with a fan between them
        const tower = { ...size, w: 36 };
        const middle: Box = { ...size, x: size.x + 38, w: 24 };
        return (
            box(tower, fins, {}, attrs) +
            box(middle, 'pc-black', { front: ['pc-fanside', side] }, attrs) +
            box({ ...tower, x: size.x + 64 }, fins, { near: ['', cap], front: ['pc-fanside', side] }, attrs)
        );
    });
}

/** A pump on the processor, hoses, and a radiator with three fans under the roof. */
function liquid(b: Build, bad: Set<Slot>): string {
    const pump: Box = { x: 100, y: 90, z: 14, w: 70, h: 70, d: 55 };
    const top = shellOf(b).box.y + 8;
    const radiator: Box = { x: 30, y: top, z: 50, w: 366, h: 30, d: 124 };
    return part('cooler', b, bad, pump, attrs => {
        const fans = Array.from({ length: 3 }, () => fan(112)).join('');
        const hose = (x: number): string =>
            box({ x, y: top + 30, z: 58, w: 10, h: pump.y - top - 30, d: 10 }, 'pc-black', {}, attrs);
        return (
            box(pump, 'pc-black', { near: ['', '<i class="pc-pump"></i>'] }, attrs) +
            box(radiator, 'pc-black', { bottom: ['pc-fanrow', fans] }, attrs) +
            hose(118) +
            hose(142)
        );
    });
}

function memory(b: Build, bad: Set<Slot>): string {
    const size: Box = { x: 196, y: 52, z: 14, w: 30, h: 134, d: 36 };
    return part('ram', b, bad, size, attrs =>
        [196, 212]
            .map(x => box({ ...size, x, w: 8 }, 'pc-black', { near: [b.ram?.rgb ? 'pc-ramrgb' : 'pc-ramcap', ''] }, attrs))
            .join('')
    );
}

function storage(b: Build, bad: Set<Slot>): string {
    const size: Box = { x: 76, y: 196, z: 14, w: 90, h: 22, d: 6 };
    const brand = b.ssd?.id === 'nv3' ? 'Kingston NV3' : 'WD_BLACK';
    return part('ssd', b, bad, size, attrs =>
        box(size, 'pc-chip', { near: ['', `<span class="pc-brand is-centre">${brand}</span>`] }, attrs)
    );
}

function graphics(b: Build, bad: Set<Slot>): string {
    // Drawn at its real length, so a long card visibly reaches further into the case
    const size: Box = { x: 14, y: 240, z: 14, w: b.gpu?.length ?? 240, h: 46, d: 118 };
    return part('gpu', b, bad, size, attrs => {
        const look = CARDS[b.gpu?.id ?? ''] ?? { fans: 2 };
        const span = size.w / look.fans;
        const fans = Array.from({ length: look.fans }, () => fan(Math.min(span - 6, size.d - 14))).join('');
        const name = `<span class="pc-brand is-centre">${b.gpu?.name.split(' ').slice(0, 3).join(' ') ?? ''}</span>`;
        const light = look.lit ? '<i class="pc-led"></i>' : '';
        return box(
            size,
            'pc-black',
            { near: ['', `${name}${light}`], bottom: ['pc-fanrow', fans], top: ['pc-backplate', name] },
            attrs
        );
    });
}

function power(b: Build, bad: Set<Slot>): string {
    const long = b.psu?.id === 'cx650' ? 125 : 150;
    const size: Box = { x: 8, y: CASE.h - 92, z: 30, w: long, h: 84, d: 150 };
    return part('psu', b, bad, size, attrs => {
        const text = `<span class="pc-brand is-centre">${b.psu?.name.split(' (')[0] ?? ''}<br>${String(b.psu?.watts ?? '')} W</span>`;
        return box(size, 'pc-black', { near: ['', text], top: ['pc-fanside', fan(Math.min(long, 120) - 10)] }, attrs);
    });
}

/** Stylised after the cases in the list: not exact, but recognisable. */
function shell(b: Build, bad: Set<Slot>): string {
    const { look, box: whole } = shellOf(b);
    const state = bad.has('case') ? ' data-state="is-bad"' : '';
    const attrs = ` data-slot="case" title="Case: ${b.case?.name ?? 'empty'}"${state}`;
    const rgb = look === 'is-h5';
    const cls = `pc-shell ${look}`;

    const io = '<i class="pc-io"></i><i class="pc-brackets"></i>';
    const top = `<i class="pc-vents"></i><button type="button" class="pc-button" data-power aria-label="Power button"></button>`;
    const fronts: Record<string, string> = {
        'is-h5': '<span class="pc-logo">NZXT</span>',
        'is-pop': '<i class="pc-drawer"></i><span class="pc-logo">fractal</span>',
        'is-north': '<span class="pc-logo">fractal</span>',
        'is-o11': '<span class="pc-logo">LIAN LI</span>'
    };

    const front = (y: number): string =>
        face('front', { x: whole.w - 40, y, z: 40, w: 26, h: 140, d: 140 }, 'pc-casefan', fan(136, rgb));
    const fans = b.case?.fans
        ? [50, 196].map(front).join('') +
          face('front', { x: 0, y: 50, z: 46, w: 8, h: 120, d: 120 }, 'pc-casefan', fan(116, rgb))
        : '';
    // The cover over the power supply at the bottom
    const floor = CASE.h - 100;
    const shroud = b.case
        ? face('top', { ...whole, y: floor, h: 100 }, `${cls} pc-shroud`) +
          face('near', { x: 190, y: floor, z: 0, w: whole.w - 190, h: 100, d: CASE.d - 4 }, `${cls} pc-shroud`)
        : '';
    const feet = [30, whole.w - 80]
        .map(x => box({ x, y: CASE.h, z: 20, w: 50, h: 12, d: CASE.d - 40 }, 'pc-black'))
        .join('');

    return (
        face('near', { ...whole, d: 0 }, `${cls} pc-tray`, '', attrs) +
        face('rear', whole, `${cls} pc-back`, io, attrs) +
        face('bottom', whole, cls, '', attrs) +
        face('top', whole, `${cls} pc-roof`, top, attrs) +
        face('front', whole, `${cls} pc-mesh`, fronts[look] ?? label('Case'), attrs) +
        face('near', whole, `${cls} pc-glass`) +
        fans +
        shroud +
        feet
    );
}

export function scene(b: Build, bad: Set<Slot>): string {
    return (
        shell(b, bad) +
        motherboard(b, bad) +
        cooler(b, bad) +
        memory(b, bad) +
        storage(b, bad) +
        graphics(b, bad) +
        power(b, bad)
    );
}
