import { escapeHtml as esc } from '../../core/dom';

/** A simple drawing of a product's pack: its shape, colours and the words printed on it. */
export interface Pack {
    shape: 'bottle' | 'tub' | 'pouch' | 'dropper';
    /** The bottle's glass or the pouch's top. */
    body: string;
    cap: string;
    /** The label, or the pouch's lower part. */
    label: string;
    /** Colour of the title. */
    ink: string;
    /** Colour of the brand name. */
    brand: string;
    /** Brand name, then the title on one or two lines separated by a line break. */
    name: string;
    title: string;
    /** A stripe across the label. */
    band?: string;
    /** An opaque tub, so that no capsules show through. */
    solid?: boolean;
}

const lines = (title: string): string[] => title.split('\n');

/** Text that shrinks to fit the width of the pack. */
function text(content: string, x: number, y: number, width: number, size: number, fill: string, weight = 700): string {
    const fitted = Math.min(size, (width / Math.max(content.length, 1)) * 1.7);
    return `<text x="${String(x)}" y="${String(y)}" font-size="${fitted.toFixed(1)}" font-weight="${String(weight)}" fill="${fill}" text-anchor="middle" font-family="system-ui,sans-serif">${esc(content)}</text>`;
}

function titles(p: Pack, top: number, width: number): string {
    return lines(p.title)
        .map((line, i) => text(line, 60, top + i * 12, width, 11, p.ink))
        .join('');
}

const bottle = (p: Pack): string => `
    <rect x="32" y="4" width="56" height="20" rx="4" fill="${p.cap}"/>
    <rect x="36" y="24" width="48" height="6" fill="${p.body}"/>
    <rect x="20" y="28" width="80" height="106" rx="14" fill="${p.body}" stroke="#0003" stroke-width="1"/>
    <rect x="20" y="52" width="80" height="66" fill="${p.label}"/>
    ${p.band ? `<rect x="20" y="52" width="80" height="7" fill="${p.band}"/>` : ''}
    ${text(p.name, 60, 72, 70, 8, p.brand)}
    ${titles(p, 88, 70)}
    <rect x="26" y="34" width="6" height="94" rx="3" fill="#fff" opacity=".22"/>`;

const tub = (p: Pack): string => `
    <rect x="16" y="8" width="88" height="22" rx="6" fill="${p.cap}" stroke="#0002"/>
    <rect x="18" y="30" width="84" height="102" rx="10" fill="${p.body}" stroke="#0003"/>
    ${
        p.solid
            ? ''
            : `<g fill="#fff" stroke="#0002" stroke-width=".8">
        <ellipse cx="36" cy="116" rx="13" ry="5" transform="rotate(-20 36 116)"/>
        <ellipse cx="62" cy="122" rx="13" ry="5" transform="rotate(12 62 122)"/>
        <ellipse cx="84" cy="114" rx="13" ry="5" transform="rotate(-8 84 114)"/>
        <ellipse cx="50" cy="106" rx="13" ry="5" transform="rotate(25 50 106)"/>
    </g>`
    }
    ${p.band ? `<rect x="18" y="40" width="84" height="5" fill="${p.band}"/>` : ''}
    ${text(p.name, 60, 56, 70, 8, p.brand)}
    ${titles(p, 74, 74)}`;

const dropper = (p: Pack): string => `
    <rect x="46" y="4" width="28" height="28" rx="12" fill="${p.cap}"/>
    <rect x="40" y="30" width="40" height="12" rx="3" fill="${p.cap}"/>
    <rect x="34" y="42" width="52" height="8" fill="${p.body}"/>
    <rect x="26" y="48" width="68" height="86" rx="14" fill="${p.body}" stroke="#0003"/>
    <rect x="26" y="72" width="68" height="46" fill="${p.label}"/>
    ${text(p.name, 60, 86, 58, 9, p.brand)}
    ${titles(p, 100, 58)}
    <rect x="31" y="54" width="5" height="74" rx="2.5" fill="#fff" opacity=".22"/>`;

const pouch = (p: Pack): string => `
    <path d="M18 8h84l4 6v112l-6 8H20l-6-8V14z" fill="${p.body}" stroke="#0003"/>
    <path d="M14 66h92v60l-6 8H20l-6-8z" fill="${p.label}"/>
    ${p.band ? `<path d="M14 82 106 60v14L14 96z" fill="${p.band}"/>` : ''}
    <rect x="18" y="8" width="84" height="6" fill="#0001"/>
    ${text(p.name, 60, 40, 66, 14, p.brand, 800)}
    ${titles(p, 98, 74)}`;

/** The pack as an inline SVG; nothing is loaded, so it adds no network request. */
export function packSvg(p: Pack, label: string): string {
    const body =
        p.shape === 'bottle' ? bottle(p) : p.shape === 'tub' ? tub(p) : p.shape === 'dropper' ? dropper(p) : pouch(p);
    return `<svg viewBox="0 0 120 140" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
