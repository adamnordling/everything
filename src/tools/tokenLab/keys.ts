import { copyText, req } from '../../core/dom';
import { button, el } from '../randomizer/ui';
import { randInt } from '../randomizer/rng';
import {
    base64ToBytes,
    base64UrlToBytes,
    bytesToBase32,
    bytesToBase64,
    bytesToBase64Url,
    bytesToHex,
    hexToBytes,
    randomBytes,
    utf8Bytes,
    utf8Text
} from './codec';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const NANO = 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict';
const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function uuidV7(): string {
    const b = randomBytes(16);
    const ms = BigInt(Date.now());
    for (let i = 0; i < 6; i++) b[i] = Number((ms >> BigInt(8 * (5 - i))) & 0xffn);
    b[6] = (b[6] & 0x0f) | 0x70;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = bytesToHex(b);
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function ulid(): string {
    let t = Date.now();
    let time = '';
    for (let i = 0; i < 10; i++) {
        time = CROCKFORD.charAt(t % 32) + time;
        t = Math.floor(t / 32);
    }
    return time + Array.from({ length: 16 }, () => CROCKFORD.charAt(randInt(32))).join('');
}

const fromAlphabet = (alphabet: string, n: number): string =>
    Array.from({ length: n }, () => alphabet.charAt(randInt(alphabet.length))).join('');

const FORMATS = ['Base64', 'Base64URL', 'Hex', 'URL', 'HTML'] as const;
type Format = (typeof FORMATS)[number];

const escapeHtml = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const unescapeHtml = (s: string): string =>
    new DOMParser().parseFromString(s, 'text/html').documentElement.textContent ?? '';

function encode(format: Format, text: string): string {
    switch (format) {
        case 'Base64':
            return bytesToBase64(utf8Bytes(text));
        case 'Base64URL':
            return bytesToBase64Url(utf8Bytes(text));
        case 'Hex':
            return bytesToHex(utf8Bytes(text));
        case 'URL':
            return encodeURIComponent(text);
        case 'HTML':
            return escapeHtml(text);
    }
}

function decode(format: Format, text: string): string {
    switch (format) {
        case 'Base64':
            return utf8Text(base64ToBytes(text.replace(/\s+/g, '')));
        case 'Base64URL':
            return utf8Text(base64UrlToBytes(text));
        case 'Hex':
            return utf8Text(hexToBytes(text));
        case 'URL':
            return decodeURIComponent(text);
        case 'HTML':
            return unescapeHtml(text);
    }
}

function valueRow(label: string, value: string): HTMLElement {
    const row = el('div', 'tk-valrow');
    const copy = button('Copy', 'btn-action-pill', () => {
        copyText(value, copy);
    });
    row.append(el('span', 'tk-label', label), el('code', 'tk-pw font-mono', value), copy);
    return row;
}

export function mountKeys(host: HTMLElement): void {
    host.innerHTML = `
        <div class="tk-card">
            <div class="tk-head"><h3>Random keys</h3><span class="tk-sub">Secure random bytes from your browser's crypto generator, shown in every common encoding.</span></div>
            <div class="tk-row">
                <label class="tk-label" for="tk-key-bytes">SIZE</label>
                <select id="tk-key-bytes" class="tk-select"><option value="16">128-bit (16 bytes)</option><option value="24">192-bit (24 bytes)</option><option value="32" selected>256-bit (32 bytes)</option><option value="48">384-bit (48 bytes)</option><option value="64">512-bit (64 bytes)</option></select>
                <span id="tk-key-btn"></span>
            </div>
            <div id="tk-key-out" class="tk-stack"></div>
        </div>
        <div class="tk-card">
            <div class="tk-head"><h3>Unique IDs</h3><span class="tk-sub">UUID v7 and ULID sort by creation time, which keeps database indexes fast. UUID v4 is fully random.</span></div>
            <div class="tk-actions" id="tk-id-btn"></div>
            <div id="tk-id-out" class="tk-stack"></div>
        </div>
        <div class="tk-card">
            <div class="tk-head"><h3>Encode and decode</h3><span class="tk-sub">UTF-8 text to Base64, Base64URL, hex, URL and HTML encodings and back.</span></div>
            <textarea id="tk-enc-in" class="tk-input font-mono" rows="3" spellcheck="false" placeholder="Text to encode, or an encoded string to decode"></textarea>
            <div class="tk-row">
                <label class="tk-label" for="tk-dec-fmt">DECODE AS</label>
                <select id="tk-dec-fmt" class="tk-select"></select>
            </div>
            <div id="tk-enc-out" class="tk-stack"></div>
        </div>`;

    const bytesSel = req<HTMLSelectElement>('#tk-key-bytes', host);
    const keyOut = req('#tk-key-out', host);
    const genKey = (): void => {
        const b = randomBytes(Number(bytesSel.value));
        keyOut.replaceChildren(
            valueRow('HEX', bytesToHex(b)),
            valueRow('BASE64', bytesToBase64(b)),
            valueRow('BASE64URL', bytesToBase64Url(b)),
            valueRow('BASE32', bytesToBase32(b))
        );
    };
    req('#tk-key-btn', host).appendChild(button('Generate', 'btn-action-pill highlight', genKey));
    bytesSel.addEventListener('change', genKey);

    const idOut = req('#tk-id-out', host);
    const genIds = (): void => {
        idOut.replaceChildren(
            valueRow('UUID V4', crypto.randomUUID()),
            valueRow('UUID V7', uuidV7()),
            valueRow('ULID', ulid()),
            valueRow('NANOID', fromAlphabet(NANO, 21)),
            valueRow('API KEY', `sk_${fromAlphabet(BASE62, 40)}`)
        );
    };
    req('#tk-id-btn', host).appendChild(button('Generate new set', 'btn-action-pill highlight', genIds));

    const fmtSel = req<HTMLSelectElement>('#tk-dec-fmt', host);
    fmtSel.innerHTML = FORMATS.map(f => `<option>${f}</option>`).join('');
    const input = req<HTMLTextAreaElement>('#tk-enc-in', host);
    const encOut = req('#tk-enc-out', host);
    const run = (): void => {
        encOut.replaceChildren();
        if (!input.value) return;
        const wrap = el('div', 'tk-stack');
        wrap.appendChild(el('span', 'tk-label', 'ENCODED'));
        FORMATS.forEach(f => wrap.appendChild(valueRow(f.toUpperCase(), encode(f, input.value))));
        const fmt = FORMATS.find(f => f === fmtSel.value) ?? 'Base64';
        wrap.appendChild(el('span', 'tk-label', `DECODED AS ${fmt.toUpperCase()}`));
        try {
            wrap.appendChild(valueRow('TEXT', decode(fmt, input.value)));
        } catch {
            wrap.appendChild(el('div', 'tk-finding tk-warn', `This is not valid ${fmt}.`));
        }
        encOut.appendChild(wrap);
    };
    input.addEventListener('input', run);
    fmtSel.addEventListener('change', run);

    genKey();
    genIds();
}
