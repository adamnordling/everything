import type { QrMatrix } from './qrCode';

export type ModuleShape = 'square' | 'rounded' | 'dots';
export type EyeShape = 'square' | 'rounded' | 'circle';

export interface QrStyle {
    fg: string;
    bg: string;
    transparent: boolean;
    moduleShape: ModuleShape;
    eyeShape: EyeShape;
    margin: number;
    /** Logo width as % of the code width. */
    logoSize: number;
}

const f = (n: number): string => String(Math.round(n * 1000) / 1000);

function modulePath(shape: ModuleShape, x: number, y: number): string {
    if (shape === 'dots') {
        const r = 0.46;
        return `M${f(x + 0.5 - r)} ${f(y + 0.5)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    }
    if (shape === 'rounded') {
        const r = 0.32;
        const s = 1 - 2 * r;
        return `M${f(x + r)} ${f(y)}h${f(s)}a${r} ${r} 0 0 1 ${r} ${r}v${f(s)}a${r} ${r} 0 0 1 ${-r} ${r}h${f(-s)}a${r} ${r} 0 0 1 ${-r} ${-r}v${f(-s)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
    }
    return `M${x} ${y}h1v1h-1z`;
}

/** Rounded rect as a closed path (clockwise), so two of them with evenodd form a ring. */
function roundRect(x: number, y: number, w: number, r: number): string {
    const s = w - 2 * r;
    return `M${f(x + r)} ${f(y)}h${f(s)}a${r} ${r} 0 0 1 ${r} ${r}v${f(s)}a${r} ${r} 0 0 1 ${-r} ${r}h${f(-s)}a${r} ${r} 0 0 1 ${-r} ${-r}v${f(-s)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

function circle(cx: number, cy: number, r: number): string {
    return `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}

function eyePath(shape: EyeShape, ox: number, oy: number): string {
    if (shape === 'circle') {
        return `${circle(ox + 3.5, oy + 3.5, 3.5)}${circle(ox + 3.5, oy + 3.5, 2.5)}${circle(ox + 3.5, oy + 3.5, 1.5)}`;
    }
    if (shape === 'rounded') {
        return `${roundRect(ox, oy, 7, 2)}${roundRect(ox + 1, oy + 1, 5, 1.2)}${roundRect(ox + 2, oy + 2, 3, 0.8)}`;
    }
    return `M${ox} ${oy}h7v7h-7zM${ox + 1} ${oy + 1}v5h5v-5zM${ox + 2} ${oy + 2}h3v3h-3z`;
}

/**
 * Builds a self-contained SVG string. `px` sets the rendered width/height (viewBox keeps it scalable).
 * `logoUrl` must be a data: URL produced by this app.
 */
export function buildQrSvg(m: QrMatrix, style: QrStyle, logoUrl: string | null, px: number): string {
    const total = m.size + style.margin * 2;
    const off = style.margin;

    const logoModules = logoUrl ? Math.round((m.size * style.logoSize) / 100) : 0;
    const logoStart = Math.floor((m.size - logoModules) / 2) - 1;
    const logoEnd = logoStart + logoModules + 2;
    const inLogo = (x: number, y: number): boolean =>
        logoModules > 0 && x >= logoStart && x < logoEnd && y >= logoStart && y < logoEnd;
    const inEye = (x: number, y: number): boolean => {
        const inCorner = (cx: number, cy: number): boolean => x >= cx && x < cx + 7 && y >= cy && y < cy + 7;
        return inCorner(0, 0) || inCorner(m.size - 7, 0) || inCorner(0, m.size - 7);
    };

    let d = '';
    for (let y = 0; y < m.size; y++) {
        for (let x = 0; x < m.size; x++) {
            if ((m.modules[y] as boolean[])[x] && !inEye(x, y) && !inLogo(x, y))
                d += modulePath(style.moduleShape, x + off, y + off);
        }
    }
    const eyes =
        eyePath(style.eyeShape, off, off) +
        eyePath(style.eyeShape, off + m.size - 7, off) +
        eyePath(style.eyeShape, off, off + m.size - 7);

    const bg = style.transparent ? '' : `<rect width="${total}" height="${total}" fill="${style.bg}"/>`;
    let logo = '';
    if (logoUrl && logoModules > 0) {
        const pad = 0.6;
        const box = logoModules + 2 * pad;
        const lx = off + (m.size - logoModules) / 2;
        // A solid backing keeps the logo readable and guarantees contrast on transparent codes.
        logo =
            `<rect x="${f(lx - pad)}" y="${f(lx - pad)}" width="${f(box)}" height="${f(box)}" rx="1.2" fill="${style.transparent ? '#ffffff' : style.bg}"/>` +
            `<image href="${logoUrl}" x="${f(lx)}" y="${f(lx)}" width="${logoModules}" height="${logoModules}" preserveAspectRatio="xMidYMid meet"/>`;
    }

    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}">` +
        bg +
        `<path d="${d}" fill="${style.fg}"${style.moduleShape === 'square' ? ' shape-rendering="crispEdges"' : ''}/>` +
        `<path d="${eyes}" fill="${style.fg}" fill-rule="evenodd"/>` +
        logo +
        '</svg>'
    );
}

/** WCAG relative-luminance contrast ratio between two #rrggbb colors. */
export function contrastRatio(a: string, b: string): number {
    const lum = (hex: string): number => {
        const [r = NaN, g = NaN, bl = NaN] = [1, 3, 5].map(i => {
            const c = parseInt(hex.slice(i, i + 2), 16) / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi = NaN, lo = NaN] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

// ---------------------------------------------------------------------------
// Payload builders
// ---------------------------------------------------------------------------

export type QrType = 'text' | 'wifi' | 'contact' | 'email' | 'phone' | 'location';

export interface QrFields {
    text: string;
    wifiSsid: string;
    wifiPass: string;
    wifiSec: 'WPA' | 'WEP' | 'nopass';
    wifiHidden: boolean;
    firstName: string;
    lastName: string;
    org: string;
    title: string;
    tel: string;
    mail: string;
    site: string;
    emailTo: string;
    emailSubject: string;
    emailBody: string;
    phoneMode: 'call' | 'sms';
    phoneNumber: string;
    smsBody: string;
    lat: string;
    lon: string;
}

export const EMPTY_FIELDS: QrFields = {
    text: '',
    wifiSsid: '',
    wifiPass: '',
    wifiSec: 'WPA',
    wifiHidden: false,
    firstName: '',
    lastName: '',
    org: '',
    title: '',
    tel: '',
    mail: '',
    site: '',
    emailTo: '',
    emailSubject: '',
    emailBody: '',
    phoneMode: 'call',
    phoneNumber: '',
    smsBody: '',
    lat: '',
    lon: ''
};

export const MAX_TEXT_CHARS = 2000;

const wifiEscape = (s: string): string => s.replace(/[\\;,:"]/g, '\\$&');
const vcardEscape = (s: string): string => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const cleanPhone = (s: string): string => s.replace(/[^\d+]/g, '');

export interface Payload {
    value: string;
    /** Why there's nothing to encode yet (missing/invalid input). */
    problem: string;
}

export function buildPayload(type: QrType, v: QrFields): Payload {
    const ok = (value: string): Payload => ({ value, problem: '' });
    const bad = (problem: string): Payload => ({ value: '', problem });

    switch (type) {
        case 'text': {
            const t = v.text.trim();
            if (!t) return bad('Type a URL or any text to generate a code.');
            if (t.length > MAX_TEXT_CHARS) return bad(`Text is too long (max ${MAX_TEXT_CHARS} characters).`);
            return ok(t);
        }
        case 'wifi': {
            if (!v.wifiSsid) return bad('Enter the network name (SSID).');
            if (v.wifiSsid.length > 32) return bad('SSID can be at most 32 characters.');
            if (v.wifiSec === 'WPA' && (v.wifiPass.length < 8 || v.wifiPass.length > 63)) {
                return bad('A WPA/WPA2/WPA3 password must be 8-63 characters.');
            }
            if (v.wifiSec === 'WEP' && !v.wifiPass) return bad('Enter the WEP key.');
            // Hex-looking values must be quoted so scanners don't read them as raw hex.
            const q = (s: string): string => (/^[0-9a-fA-F]+$/.test(s) ? `"${s}"` : wifiEscape(s));
            const pass = v.wifiSec === 'nopass' ? '' : `P:${q(v.wifiPass)};`;
            return ok(`WIFI:T:${v.wifiSec};S:${q(v.wifiSsid)};${pass}${v.wifiHidden ? 'H:true;' : ''};`);
        }
        case 'contact': {
            if (!v.firstName && !v.lastName && !v.org) return bad('Enter at least a name or organization.');
            const lines = [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `N:${vcardEscape(v.lastName)};${vcardEscape(v.firstName)};;;`,
                `FN:${vcardEscape(`${v.firstName} ${v.lastName}`.trim() || v.org)}`
            ];
            if (v.org) lines.push(`ORG:${vcardEscape(v.org)}`);
            if (v.title) lines.push(`TITLE:${vcardEscape(v.title)}`);
            if (v.tel) lines.push(`TEL;TYPE=CELL:${cleanPhone(v.tel)}`);
            if (v.mail) lines.push(`EMAIL:${vcardEscape(v.mail.trim())}`);
            if (v.site) lines.push(`URL:${vcardEscape(v.site.trim())}`);
            lines.push('END:VCARD');
            return ok(lines.join('\n'));
        }
        case 'email': {
            const to = v.emailTo.trim();
            // Reject ? & = # % so the address can't smuggle extra mailto parameters (e.g. bcc).
            if (to.length > 254 || !/^[^\s@?&=#%]+@[^\s@?&=#%]+\.[^\s@?&=#%]+$/.test(to)) {
                return bad('Enter a valid email address.');
            }
            const q: string[] = [];
            if (v.emailSubject) q.push(`subject=${encodeURIComponent(v.emailSubject)}`);
            if (v.emailBody) q.push(`body=${encodeURIComponent(v.emailBody)}`);
            return ok(`mailto:${to}${q.length ? `?${q.join('&')}` : ''}`);
        }
        case 'phone': {
            const num = cleanPhone(v.phoneNumber);
            if (num.replace('+', '').length < 3) return bad('Enter a phone number.');
            if (v.phoneMode === 'call') return ok(`tel:${num}`);
            return ok(`sms:${num}${v.smsBody ? `?body=${encodeURIComponent(v.smsBody)}` : ''}`);
        }
        case 'location': {
            const lat = Number(v.lat);
            const lon = Number(v.lon);
            if (v.lat.trim() === '' || v.lon.trim() === '' || !Number.isFinite(lat) || !Number.isFinite(lon)) {
                return bad('Enter latitude and longitude.');
            }
            if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return bad('Latitude is ±90, longitude ±180.');
            return ok(`geo:${lat},${lon}`);
        }
    }
}
