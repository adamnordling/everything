import { asBuffer, base64ToBytes, base64UrlToBytes, bytesToBase64Url, utf8Bytes, utf8Text } from './codec';

export type Tone = 'ok' | 'warn' | 'bad' | 'info';
export interface Finding {
    tone: Tone;
    text: string;
}

export interface DecodedJwt {
    header: Record<string, unknown>;
    payload: Record<string, unknown>;
    signature: Uint8Array;
    parts: [string, string, string];
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

function parseSegment(seg: string, what: string): Json {
    let value: unknown;
    try {
        value = JSON.parse(utf8Text(base64UrlToBytes(seg)));
    } catch {
        throw new Error(`The ${what} is not valid Base64URL-encoded JSON.`);
    }
    if (!isObject(value)) throw new Error(`The ${what} must be a JSON object.`);
    return value;
}

/** Accepts a bare token, `Bearer <token>`, or a token wrapped in quotes. */
export function cleanToken(raw: string): string {
    return raw
        .trim()
        .replace(/^authorization:\s*/i, '')
        .replace(/^bearer\s+/i, '')
        .replace(/^["']|["']$/g, '')
        .replace(/\s+/g, '');
}

export function decodeJwt(raw: string): DecodedJwt {
    const token = cleanToken(raw);
    const parts = token.split('.');
    if (parts.length === 5)
        throw new Error(
            'This looks like an encrypted token (JWE). Only signed tokens (JWS) can be decoded without the key.'
        );
    if (parts.length !== 3 && !(parts.length === 2 && token.length > 0))
        throw new Error('A JWT has three dot-separated parts: header.payload.signature.');
    const [h = '', p = '', s = ''] = parts;
    return {
        header: parseSegment(h, 'header'),
        payload: parseSegment(p, 'payload'),
        signature: s ? base64UrlToBytes(s) : new Uint8Array(0),
        parts: [h, p, s]
    };
}

export function fmtRelative(seconds: number): string {
    const abs = Math.abs(Math.round(seconds));
    const units: Array<[string, number]> = [
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
        ['second', 1]
    ];
    const parts: string[] = [];
    let rest = abs;
    for (const [name, size] of units) {
        const n = Math.floor(rest / size);
        rest -= n * size;
        if (n > 0 && parts.length < 2) parts.push(`${n} ${name}${n === 1 ? '' : 's'}`);
    }
    const text = parts.length > 0 ? parts.join(' ') : '0 seconds';
    return seconds >= 0 ? `in ${text}` : `${text} ago`;
}

export const TIME_CLAIMS = ['exp', 'nbf', 'iat'] as const;

export function analyze(d: DecodedJwt, nowSec: number): Finding[] {
    const out: Finding[] = [];
    const alg = typeof d.header['alg'] === 'string' ? d.header['alg'] : '';
    if (alg.toLowerCase() === 'none' || alg === '') {
        out.push({
            tone: 'bad',
            text: 'Algorithm is "none" or missing: the token is unsigned. Any server that accepts it will accept forged tokens.'
        });
    } else if (/^HS/.test(alg)) {
        out.push({
            tone: 'info',
            text: `${alg} is symmetric: whoever can verify tokens can also create them. The secret should be at least 32 random bytes.`
        });
    }
    const num = (k: string): number | null => (typeof d.payload[k] === 'number' ? d.payload[k] : null);
    const exp = num('exp');
    const nbf = num('nbf');
    const iat = num('iat');
    if (exp === null) out.push({ tone: 'warn', text: 'No "exp" claim: this token never expires.' });
    else if (exp < nowSec) out.push({ tone: 'bad', text: `Expired ${fmtRelative(exp - nowSec)}.` });
    else out.push({ tone: 'ok', text: `Not expired. Expires ${fmtRelative(exp - nowSec)}.` });
    if (nbf !== null && nbf > nowSec)
        out.push({ tone: 'warn', text: `Not valid yet: "nbf" is ${fmtRelative(nbf - nowSec)}.` });
    if (iat !== null && iat > nowSec + 60)
        out.push({
            tone: 'warn',
            text: 'Issued in the future ("iat"): clocks are out of sync or the token is forged.'
        });
    if (exp !== null && iat !== null && exp - iat > 366 * 86400)
        out.push({ tone: 'warn', text: 'Lifetime is longer than a year. Long-lived tokens are hard to revoke.' });
    if (!('iss' in d.payload)) out.push({ tone: 'info', text: 'No "iss" (issuer) claim.' });
    if (!('aud' in d.payload))
        out.push({
            tone: 'info',
            text: 'No "aud" (audience) claim: a token meant for one service may be accepted by another.'
        });
    for (const k of ['jku', 'x5u', 'jwk']) {
        if (k in d.header)
            out.push({
                tone: 'warn',
                text: `Header contains "${k}". Servers must never fetch or trust keys named by the token itself.`
            });
    }
    if ('kid' in d.header)
        out.push({
            tone: 'info',
            text: '"kid" is attacker-controlled input: never use it unvalidated in file paths or database queries.'
        });
    if (d.signature.length === 0 && alg.toLowerCase() !== 'none')
        out.push({ tone: 'bad', text: 'The signature part is empty.' });
    return out;
}

// --- verification -----------------------------------------------------------------------------

interface AlgSpec {
    kind: 'hmac' | 'rsa' | 'pss' | 'ecdsa' | 'eddsa';
    hash: 'SHA-256' | 'SHA-384' | 'SHA-512';
    curve?: 'P-256' | 'P-384' | 'P-521';
}

const ALGS: Record<string, AlgSpec | undefined> = {
    HS256: { kind: 'hmac', hash: 'SHA-256' },
    HS384: { kind: 'hmac', hash: 'SHA-384' },
    HS512: { kind: 'hmac', hash: 'SHA-512' },
    RS256: { kind: 'rsa', hash: 'SHA-256' },
    RS384: { kind: 'rsa', hash: 'SHA-384' },
    RS512: { kind: 'rsa', hash: 'SHA-512' },
    PS256: { kind: 'pss', hash: 'SHA-256' },
    PS384: { kind: 'pss', hash: 'SHA-384' },
    PS512: { kind: 'pss', hash: 'SHA-512' },
    ES256: { kind: 'ecdsa', hash: 'SHA-256', curve: 'P-256' },
    ES384: { kind: 'ecdsa', hash: 'SHA-384', curve: 'P-384' },
    ES512: { kind: 'ecdsa', hash: 'SHA-512', curve: 'P-521' },
    EdDSA: { kind: 'eddsa', hash: 'SHA-512' }
};

interface Tlv {
    tag: number;
    start: number;
    end: number;
    tagStart: number;
}

function readTlv(b: Uint8Array, pos: number): Tlv {
    const tagStart = pos;
    const tag = b.at(pos++) ?? 0;
    let len = b.at(pos++) ?? 0;
    if (len & 0x80) {
        const n = len & 0x7f;
        len = 0;
        for (let i = 0; i < n; i++) len = (len << 8) | (b.at(pos++) ?? 0);
    }
    return { tag, start: pos, end: pos + len, tagStart };
}

/** Pulls the SubjectPublicKeyInfo out of an X.509 certificate so a cert can be used as a key. */
function spkiFromCertificate(der: Uint8Array): Uint8Array {
    const cert = readTlv(der, 0);
    const tbs = readTlv(der, cert.start);
    const children: Tlv[] = [];
    for (let p = tbs.start; p < tbs.end;) {
        const c = readTlv(der, p);
        children.push(c);
        p = c.end;
    }
    const index = children.at(0)?.tag === 0xa0 ? 6 : 5;
    const spki = children.at(index);
    if (!spki) throw new Error('Could not read the certificate.');
    return der.slice(spki.tagStart, spki.end);
}

function pemBody(pem: string): { label: string; der: Uint8Array } | null {
    const m = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/.exec(pem);
    if (!m) return null;
    return { label: m.at(1) ?? '', der: base64ToBytes((m.at(2) ?? '').replace(/\s+/g, '')) };
}

async function importKey(spec: AlgSpec, input: string, secretIsBase64Url: boolean, kid: unknown): Promise<CryptoKey> {
    const text = input.trim();
    if (!text) throw new Error('Paste a key first.');
    if (spec.kind === 'hmac') {
        const raw = secretIsBase64Url ? base64UrlToBytes(text) : utf8Bytes(input);
        return crypto.subtle.importKey('raw', asBuffer(raw), { name: 'HMAC', hash: spec.hash }, false, ['verify']);
    }
    const algorithm: AlgorithmIdentifier | RsaHashedImportParams | EcKeyImportParams =
        spec.kind === 'rsa'
            ? { name: 'RSASSA-PKCS1-v1_5', hash: spec.hash }
            : spec.kind === 'pss'
              ? { name: 'RSA-PSS', hash: spec.hash }
              : spec.kind === 'ecdsa'
                ? { name: 'ECDSA', namedCurve: spec.curve ?? 'P-256' }
                : { name: 'Ed25519' };
    if (text.startsWith('{')) {
        let jwk: unknown;
        try {
            jwk = JSON.parse(text);
        } catch {
            throw new Error('The JWK is not valid JSON.');
        }
        if (isObject(jwk) && Array.isArray(jwk['keys'])) {
            const keys = (jwk['keys'] as unknown[]).filter(isObject);
            jwk = keys.find(k => k['kid'] === kid) ?? keys.at(0);
        }
        if (!isObject(jwk)) throw new Error('No key found in the JWK.');
        return crypto.subtle.importKey('jwk', jwk as JsonWebKey, algorithm, false, ['verify']);
    }
    const pem = pemBody(text);
    if (!pem) throw new Error('Paste a PEM public key ("BEGIN PUBLIC KEY"), a certificate, or a JWK.');
    if (pem.label === 'RSA PUBLIC KEY')
        throw new Error('PKCS#1 keys are not supported. Convert with: openssl rsa -RSAPublicKey_in -pubout');
    if (pem.label.includes('PRIVATE')) throw new Error('That is a private key. Paste the public key instead.');
    const spki = pem.label === 'CERTIFICATE' ? spkiFromCertificate(pem.der) : pem.der;
    return crypto.subtle.importKey('spki', asBuffer(spki), algorithm, false, ['verify']);
}

export async function verifyJwt(
    d: DecodedJwt,
    keyInput: string,
    secretIsBase64Url: boolean
): Promise<{ valid: boolean; note: string }> {
    const alg = typeof d.header['alg'] === 'string' ? d.header['alg'] : '';
    const spec = ALGS[alg];
    if (!spec)
        throw new Error(
            alg ? `Algorithm "${alg}" is not supported for verification here.` : 'The token has no "alg" header.'
        );
    const key = await importKey(spec, keyInput, secretIsBase64Url, d.header['kid']);
    const data = asBuffer(utf8Bytes(`${d.parts[0]}.${d.parts[1]}`));
    const sig = asBuffer(d.signature);
    const params: AlgorithmIdentifier | RsaPssParams | EcdsaParams =
        spec.kind === 'hmac'
            ? { name: 'HMAC' }
            : spec.kind === 'rsa'
              ? { name: 'RSASSA-PKCS1-v1_5' }
              : spec.kind === 'pss'
                ? { name: 'RSA-PSS', saltLength: Number(spec.hash.slice(4)) / 8 }
                : spec.kind === 'ecdsa'
                  ? { name: 'ECDSA', hash: spec.hash }
                  : { name: 'Ed25519' };
    const valid = await crypto.subtle.verify(params, key, sig, data);
    return { valid, note: alg };
}

export async function signHs(
    header: Json,
    payload: Json,
    secret: string,
    alg: 'HS256' | 'HS384' | 'HS512'
): Promise<string> {
    const spec = ALGS[alg];
    if (!spec) throw new Error('Unsupported algorithm.');
    const h = bytesToBase64Url(utf8Bytes(JSON.stringify({ ...header, alg })));
    const p = bytesToBase64Url(utf8Bytes(JSON.stringify(payload)));
    const key = await crypto.subtle.importKey(
        'raw',
        asBuffer(utf8Bytes(secret)),
        { name: 'HMAC', hash: spec.hash },
        false,
        ['sign']
    );
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, asBuffer(utf8Bytes(`${h}.${p}`))));
    return `${h}.${p}.${bytesToBase64Url(sig)}`;
}
