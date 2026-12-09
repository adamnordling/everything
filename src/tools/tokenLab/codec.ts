/** Byte and text encodings shared by the tools in this view. */

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });

export const utf8Bytes = (s: string): Uint8Array => enc.encode(s);
export const utf8Text = (b: Uint8Array): string => dec.decode(b);

export function bytesToBase64(b: Uint8Array): string {
    let bin = '';
    for (const x of b) bin += String.fromCharCode(x);
    return btoa(bin);
}

export function base64ToBytes(s: string): Uint8Array {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

export const bytesToBase64Url = (b: Uint8Array): string =>
    bytesToBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function base64UrlToBytes(s: string): Uint8Array {
    const clean = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    return base64ToBytes(clean + '='.repeat((4 - (clean.length % 4)) % 4));
}

export const bytesToHex = (b: Uint8Array): string => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

export function hexToBytes(s: string): Uint8Array {
    const clean = s.replace(/[\s:]/g, '').replace(/^0x/i, '');
    if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(clean)) throw new Error('Not valid hex.');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    return out;
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function bytesToBase32(b: Uint8Array): string {
    let bits = 0;
    let value = 0;
    let out = '';
    for (const x of b) {
        value = (value << 8) | x;
        bits += 8;
        while (bits >= 5) {
            out += B32.charAt((value >>> (bits - 5)) & 31);
            bits -= 5;
        }
    }
    if (bits > 0) out += B32.charAt((value << (5 - bits)) & 31);
    return out;
}

export function base32ToBytes(s: string): Uint8Array {
    const clean = s.toUpperCase().replace(/[\s=-]/g, '');
    if (!/^[A-Z2-7]+$/.test(clean)) throw new Error('Base32 uses only A-Z and 2-7.');
    const out: number[] = [];
    let bits = 0;
    let value = 0;
    for (const ch of clean) {
        value = (value << 5) | B32.indexOf(ch);
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return Uint8Array.from(out);
}

export const randomBytes = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n));

/** WebCrypto wants a plain ArrayBuffer, not a view that may sit on a shared buffer. */
export const asBuffer = (b: Uint8Array): ArrayBuffer => b.slice().buffer;
