import { SLOTS, type Slot } from './data';
import type { Build } from './check';

interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

/**
 * The open case seen from the side, about one unit to the millimetre. Chosen parts are solid, empty places dashed,
 * and parts that do not fit are red.
 */
export function drawing(b: Build, bad: Set<Slot>): string {
    const small = b.board?.size === 'mATX';
    const part = (slot: Slot, r: Rect, label: string, inner = ''): string => {
        const state = bad.has(slot) ? ' is-bad' : b[slot] ? ' is-on' : '';
        const name = b[slot]?.name ?? (slot === 'cooler' && b.cpu?.cooler ? 'Included cooler' : 'empty');
        return `<g class="pc-part pc-${slot}${state}" data-slot="${slot}"><title>${SLOTS[slot]}: ${name}</title><rect x="${String(r.x)}" y="${String(r.y)}" width="${String(r.w)}" height="${String(r.h)}" rx="4"/>${inner}<text x="${String(r.x + r.w / 2)}" y="${String(r.y + r.h / 2 + 4)}">${label}</text></g>`;
    };
    const fan = (x: number, y: number, r: number): string =>
        `<circle class="pc-fan" cx="${String(x)}" cy="${String(y)}" r="${String(r)}"/>`;

    // The card is drawn at its real length, so a long one visibly reaches further
    const length = b.gpu?.length ?? 240;
    const fans = b.gpu && length > 200 ? 3 : 2;
    const gpuFans = Array.from({ length: fans }, (_, i) =>
        fan(50 + (length / fans) * (i + 0.5), 270, Math.min(22, length / fans / 2 - 6))
    ).join('');

    const ramSticks = b.ram
        ? [262, 280].map(x => `<rect class="pc-detail" x="${String(x)}" y="56" width="8" height="128" rx="2"/>`).join('')
        : '';

    return `<svg viewBox="0 0 480 470" role="img" aria-label="Drawing of the computer with the chosen parts">
        ${part('case', { x: 8, y: 8, w: 464, h: 454 }, '')}
        ${part('board', { x: 40, y: 32, w: 290, h: small ? 290 : 330 }, '')}
        ${part('cooler', { x: 100, y: 52, w: 140, h: 140 }, '', b.cooler || b.cpu?.cooler ? fan(170, 122, 56) : '')}
        ${part('cpu', { x: 140, y: 92, w: 60, h: 60 }, 'CPU')}
        ${part('ram', { x: 256, y: 50, w: 38, h: 140 }, 'RAM', ramSticks)}
        ${part('ssd', { x: 100, y: 204, w: 140, h: 24 }, 'SSD')}
        ${part('gpu', { x: 50, y: 242, w: length, h: 56 }, 'GPU', gpuFans)}
        ${part('psu', { x: 30, y: 376, w: 170, h: 72 }, b.psu ? `${String(b.psu.watts)} W` : 'PSU')}
        <g class="pc-front">${[90, 210, 330].map(y => fan(428, y, 34)).join('')}</g>
        <text class="pc-caption" x="340" y="438">${b.case ? 'Front →' : 'Case: empty'}</text>
    </svg>`;
}
