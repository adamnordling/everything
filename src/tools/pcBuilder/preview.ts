import { escapeHtml } from '../../core/dom';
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

/** How each case is drawn; North XL is bigger and the O11 Mini smaller than the rest. */
const SHELLS: Record<string, { look: string; box: Box }> = {
    h5: { look: 'is-h5', box: { x: 0, y: 0, z: 0, ...CASE } },
    popsilent: { look: 'is-pop', box: { x: 0, y: 0, z: 0, ...CASE } },
    northxl: { look: 'is-north', box: { x: 0, y: -34, z: 0, w: 476, h: CASE.h + 34, d: CASE.d } },
    o11mini: { look: 'is-o11', box: { x: 0, y: 14, z: 0, w: 424, h: CASE.h - 14, d: CASE.d } }
};
/** A searched case gets a plain white or black look. */
const shellOf = (b: Build): { look: string; box: Box } =>
    SHELLS[b.case?.id ?? ''] ?? {
        look: b.case ? (b.case.white ? 'is-h5' : 'is-pop') : 'is-empty',
        box: { x: 0, y: 0, z: 0, ...CASE }
    };

/** A part's place: its faces when chosen, else a dashed outline. Red when it does not fit. */
function part(slot: Slot, b: Build, bad: Set<Slot>, size: Box, draw: (attrs: string) => string): string {
    const state = bad.has(slot) ? ' is-bad' : '';
    const chosen = b[slot];
    const attrs = ` data-slot="${slot}" title="${SLOTS[slot]}: ${escapeHtml(chosen?.name ?? 'empty')}"`;
    if (!chosen) return box(size, 'pc-ghost', { near: ['', label(SLOTS[slot])] }, attrs);
    return draw(`${attrs} data-state="${state.trim()}"`);
}

/** ITX boards are drawn like mATX ones. */
const isSmall = (b: Build): boolean => b.board?.size === 'mATX' || b.board?.size === 'ITX';
export const boardHeight = (b: Build): number => (isSmall(b) ? 244 : 305);
export const psuLength = (b: Build): number => Math.min(220, Math.max(100, b.psu?.length ?? 150));
/** The first word of a part's name, which is nearly always its maker. */
const maker = (name: string | undefined): string => escapeHtml(name?.split(' ')[0] ?? '');

function motherboard(b: Build, bad: Set<Slot>): string {
    const small = isSmall(b);
    const board: Box = { x: 22, y: 34, z: 8, w: 244, h: boardHeight(b), d: 6 };
    return part('board', b, bad, board, attrs => {
        // The heat sinks, sockets and slots printed on and standing off the board
        const chips = `
            <i class="pc-socket" style="left:62px;top:50px;width:66px;height:66px"></i>
            <i class="pc-slotline" style="left:22px;top:196px;width:178px"></i>
            ${small ? '' : '<i class="pc-slotline" style="left:22px;top:250px;width:178px"></i>'}
            <i class="pc-sink" style="left:4px;top:8px;width:36px;height:120px"></i>
            <i class="pc-sink" style="left:46px;top:6px;width:108px;height:26px"></i>
            <i class="pc-sink" style="left:150px;top:${small ? '176' : '210'}px;width:74px;height:56px"></i>
            <span class="pc-brand" style="left:14px;bottom:8px">${escapeHtml(b.board?.chipset ?? '')}</span>`;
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
        const white = b.cooler?.white === true || b.cooler?.id === 'ak400g2';
        const fins = white ? 'pc-fins is-white' : 'pc-fins';
        const cap = `<span class="pc-brand is-centre">${maker(b.cooler?.name)}</span>`;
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

/** A pump on the processor, hoses, and a radiator with its fans under the roof. */
function liquid(b: Build, bad: Set<Slot>): string {
    const pump: Box = { x: 100, y: 90, z: 14, w: 70, h: 70, d: 55 };
    const top = shellOf(b).box.y + 8;
    const length = b.cooler?.radiator ?? 360;
    // Radiators are built for 120 or 140 mm fans; the longest is cut short to stay inside the case
    const count = length % 140 === 0 ? length / 140 : Math.max(1, Math.round(length / 120));
    const radiator: Box = { x: 30, y: top, z: 50, w: Math.min(390, length + 6), h: 30, d: 124 };
    return part('cooler', b, bad, pump, attrs => {
        const size = Math.min(112, radiator.w / count - 6);
        const fans = Array.from({ length: count }, () => fan(size, b.cooler?.rgb)).join('');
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
            .map(x =>
                box({ ...size, x, w: 8 }, 'pc-black', { near: [b.ram?.rgb ? 'pc-ramrgb' : 'pc-ramcap', ''] }, attrs)
            )
            .join('')
    );
}

function storage(b: Build, bad: Set<Slot>): string {
    const size: Box = { x: 76, y: 196, z: 14, w: 90, h: 22, d: 6 };
    const brand = maker(b.ssd?.name);
    return part('ssd', b, bad, size, attrs =>
        box(size, 'pc-chip', { near: ['', `<span class="pc-brand is-centre">${brand}</span>`] }, attrs)
    );
}

function graphics(b: Build, bad: Set<Slot>): string {
    // Drawn at its real length, so a long card visibly reaches further into the case
    const size: Box = { x: 14, y: 240, z: 14, w: b.gpu?.length ?? 240, h: 46, d: 118 };
    return part('gpu', b, bad, size, attrs => {
        const look = { fans: b.gpu?.fans ?? 2, lit: b.gpu?.lit };
        const span = size.w / look.fans;
        const fans = Array.from({ length: look.fans }, () => fan(Math.min(span - 6, size.d - 14))).join('');
        const name = `<span class="pc-brand is-centre">${escapeHtml(b.gpu?.name.split(' ').slice(0, 3).join(' ') ?? '')}</span>`;
        const light = look.lit ? '<i class="pc-led"></i>' : '';
        return box(
            size,
            b.gpu?.white ? 'pc-black pc-white' : 'pc-black',
            { near: ['', `${name}${light}`], bottom: ['pc-fanrow', fans], top: ['pc-backplate', name] },
            attrs
        );
    });
}

function power(b: Build, bad: Set<Slot>): string {
    const long = psuLength(b);
    const size: Box = { x: 8, y: CASE.h - 92, z: 30, w: long, h: 84, d: 150 };
    return part('psu', b, bad, size, attrs => {
        const text = `<span class="pc-brand is-centre">${escapeHtml(b.psu?.name.split(' (')[0] ?? '')}<br>${String(b.psu?.watts ?? '')} W</span>`;
        return box(size, 'pc-black', { near: ['', text], top: ['pc-fanside', fan(Math.min(long, 120) - 10)] }, attrs);
    });
}

/**
 * The fans in the case: two in front, one at the back and three under the roof, filled in that order. Those that
 * come with the case take the first three places; `included` is null when it has none, else whether they are lit.
 */
function caseFans(b: Build, whole: Box, included: boolean | null): string {
    type Place = (lit: boolean) => string;
    const front =
        (y: number): Place =>
        lit =>
            face('front', { x: whole.w - 40, y, z: 40, w: 26, h: 140, d: 140 }, 'pc-casefan', fan(136, lit));
    const rear: Place = lit => face('front', { x: 0, y: 50, z: 46, w: 8, h: 120, d: 120 }, 'pc-casefan', fan(116, lit));
    const roof =
        (x: number): Place =>
        lit =>
            face('top', { x, y: whole.y + 10, z: 48, w: 116, h: 1, d: 116 }, 'pc-casefan', fan(112, lit));
    // A radiator fills the roof
    const places = [front(50), front(196), rear, ...(b.cooler?.radiator ? [] : [40, 164, 288].map(roof))];
    const first = included === null ? 0 : 3;
    return places
        .map((place, i) => {
            if (i < first) return place(included === true);
            return i < first + (b.fans?.count ?? 0) ? place(b.fans?.rgb === true) : '';
        })
        .join('');
}

/** Stylised after the cases in the list: not exact, but recognisable. */
function shell(b: Build, bad: Set<Slot>): string {
    const { look, box: whole } = shellOf(b);
    const state = bad.has('case') ? ' data-state="is-bad"' : '';
    const attrs = ` data-slot="case" title="Case: ${escapeHtml(b.case?.name ?? 'empty')}"${state}`;
    // The database does not say whether a case has fans; one sold as RGB comes with them
    const soldRgb = b.case?.row !== undefined && /\bA?RGB\b/i.test(b.case.name);
    const rgb = b.case?.id === 'h5' || soldRgb;
    const cls = `pc-shell ${look}`;

    const io = '<i class="pc-io"></i><i class="pc-brackets"></i>';
    const top = `<i class="pc-vents"></i><button type="button" class="pc-button" data-power aria-label="Power button"></button>`;
    const fronts: Record<string, string> = {
        'is-h5': '<span class="pc-logo">NZXT</span>',
        'is-pop': '<i class="pc-drawer"></i><span class="pc-logo">fractal</span>',
        'is-north': '<span class="pc-logo">fractal</span>',
        'is-o11': '<span class="pc-logo">LIAN LI</span>'
    };

    // A searched case only carries its maker's name, not a listed case's details
    const logo = b.case?.row ? `<span class="pc-logo">${maker(b.case.name)}</span>` : fronts[look];

    const fans = b.case ? caseFans(b, whole, b.case.fans || soldRgb ? rgb : null) : '';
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
        face('front', whole, `${cls} pc-mesh`, logo ?? label('Case'), attrs) +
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
