import { bytesToBase64, bytesToBase64Url, bytesToHex } from '../../core/bytes';

export { bytesToBase64, bytesToHex };

export type HashAlgoId = 'sha256' | 'sha384' | 'sha512' | 'sha1' | 'md5' | 'crc32';
export type OutputEncoding = 'hex' | 'HEX' | 'base64' | 'base64url' | 'sri' | 'colon';
export type InputEncoding = 'utf8' | 'hex' | 'base64';
export type NewlineMode = 'preserve' | 'lf' | 'crlf' | 'trim';

export interface DigestSet {
    sha256: Uint8Array;
    sha384: Uint8Array;
    sha512: Uint8Array;
    sha1: Uint8Array;
    md5: Uint8Array;
    crc32: Uint8Array;
}

export interface HashIdentification {
    inputLength: number;
    bitLength: number | null;
    encoding: string;
    candidates: Array<{ name: string; confidence: 'High' | 'Medium' | 'Low'; notes: string }>;
}

const CRC32_TABLE = ((): Uint32Array => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

const MD5_SHIFTS = new Uint8Array([
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15,
    21
]);

const MD5_K = ((): Uint32Array => {
    const k = new Uint32Array(64);
    for (let i = 0; i < 64; i++) {
        k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
    }
    return k;
})();

const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
    0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
    0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
    0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
    0xc67178f2
]);

const SHA512_K: readonly bigint[] = [
    0x428a2f98d728ae22n,
    0x7137449123ef65cdn,
    0xb5c0fbcfec4d3b2fn,
    0xe9b5dba58189dbbcn,
    0x3956c25bf348b538n,
    0x59f111f1b605d019n,
    0x923f82a4af194f9bn,
    0xab1c5ed5da6d8118n,
    0xd807aa98a3030242n,
    0x12835b0145706fben,
    0x243185be4ee4b28cn,
    0x550c7dc3d5ffb4e2n,
    0x72be5d74f27b896fn,
    0x80deb1fe3b1696b1n,
    0x9bdc06a725c71235n,
    0xc19bf174cf692694n,
    0xe49b69c19ef14ad2n,
    0xefbe4786384f25e3n,
    0x0fc19dc68b8cd5b5n,
    0x240ca1cc77ac9c65n,
    0x2de92c6f592b0275n,
    0x4a7484aa6ea6e483n,
    0x5cb0a9dcbd41fbd4n,
    0x76f988da831153b5n,
    0x983e5152ee66dfabn,
    0xa831c66d2db43210n,
    0xb00327c898fb213fn,
    0xbf597fc7beef0ee4n,
    0xc6e00bf33da88fc2n,
    0xd5a79147930aa725n,
    0x06ca6351e003826fn,
    0x142929670a0e6e70n,
    0x27b70a8546d22ffcn,
    0x2e1b21385c26c926n,
    0x4d2c6dfc5ac42aedn,
    0x53380d139d95b3dfn,
    0x650a73548baf63den,
    0x766a0abb3c77b2a8n,
    0x81c2c92e47edaee6n,
    0x92722c851482353bn,
    0xa2bfe8a14cf10364n,
    0xa81a664bbc423001n,
    0xc24b8b70d0f89791n,
    0xc76c51a30654be30n,
    0xd192e819d6ef5218n,
    0xd69906245565a910n,
    0xf40e35855771202an,
    0x106aa07032bbd1b8n,
    0x19a4c116b8d2d0c8n,
    0x1e376c085141ab53n,
    0x2748774cdf8eeb99n,
    0x34b0bcb5e19b48a8n,
    0x391c0cb3c5c95a63n,
    0x4ed8aa4ae3418acbn,
    0x5b9cca4f7763e373n,
    0x682e6ff3d6b2b8a3n,
    0x748f82ee5defb2fcn,
    0x78a5636f43172f60n,
    0x84c87814a1f0ab72n,
    0x8cc702081a6439ecn,
    0x90befffa23631e28n,
    0xa4506cebde82bde9n,
    0xbef9a3f7b2c67915n,
    0xc67178f2e372532bn,
    0xca273eceea26619cn,
    0xd186b8c721c0c207n,
    0xeada7dd6cde0eb1en,
    0xf57d4f7fee6ed178n,
    0x06f067aa72176fban,
    0x0a637dc5a2c898a6n,
    0x113f9804bef90daen,
    0x1b710b35131c471bn,
    0x28db77f523047d84n,
    0x32caab7b40c72493n,
    0x3c9ebe0a15c9bebcn,
    0x431d67c49c100d4cn,
    0x4cc5d4becb3e42b6n,
    0x597f299cfc657e2an,
    0x5fcb6fab3ad6faecn,
    0x6c44198c4a475817n
];

/** Splits 64-bit words into 32-bit halves, high half first: BigInt arithmetic is far slower. */
const toHalves = (words: readonly bigint[]): Int32Array =>
    Int32Array.from(words.flatMap(word => [Number(word >> 32n), Number(word & 0xffffffffn)]));

const SHA512_K_HALVES = toHalves(SHA512_K);

function rotl32(val: number, bits: number): number {
    return ((val << bits) | (val >>> (32 - bits))) >>> 0;
}

function rotr32(val: number, bits: number): number {
    return ((val >>> bits) | (val << (32 - bits))) >>> 0;
}

const MASK64 = 0xffffffffffffffffn;
const TWO_32 = 0x100000000;

export class Crc32Stream {
    private crc = 0xffffffff;

    update(chunk: Uint8Array): void {
        let c = this.crc;
        for (let i = 0; i < chunk.length; i++) {
            c = (CRC32_TABLE[(c ^ (chunk[i] as number)) & 0xff] as number) ^ (c >>> 8);
        }
        this.crc = c;
    }

    digest(): Uint8Array {
        const final = (this.crc ^ 0xffffffff) >>> 0;
        const out = new Uint8Array(4);
        new DataView(out.buffer).setUint32(0, final, false);
        return out;
    }
}

/** Shared buffering and padding for the 64-byte-block hashes (MD5, SHA-1, SHA-256). */
abstract class Block64Stream {
    protected readonly buf = new Uint8Array(64);
    private readonly bufView = new DataView(this.buf.buffer);
    protected bufLen = 0;
    protected totalBytes = 0;

    /** Hashes the block that starts at `at`; one view serves a whole chunk, as a file has millions of blocks. */
    protected abstract compress(view: DataView, at: number): void;

    update(chunk: Uint8Array): void {
        this.totalBytes += chunk.length;
        let offset = 0;
        if (this.bufLen > 0) {
            const need = 64 - this.bufLen;
            if (chunk.length < need) {
                this.buf.set(chunk, this.bufLen);
                this.bufLen += chunk.length;
                return;
            }
            this.buf.set(chunk.subarray(0, need), this.bufLen);
            this.compress(this.bufView, 0);
            this.bufLen = 0;
            offset = need;
        }

        const view = new DataView(chunk.buffer, chunk.byteOffset, chunk.length);
        while (offset + 64 <= chunk.length) {
            this.compress(view, offset);
            offset += 64;
        }

        if (offset < chunk.length) {
            const rem = chunk.subarray(offset);
            this.buf.set(rem, 0);
            this.bufLen = rem.length;
        }
    }

    /** Appends 0x80, zeros and the message bit length (little-endian for MD5, big-endian for SHA). */
    protected appendPadding(littleEndian: boolean): void {
        const pad = new Uint8Array(this.bufLen < 56 ? 64 - this.bufLen : 128 - this.bufLen);
        pad[0] = 0x80;
        const bitLen = BigInt(this.totalBytes) * 8n;
        const low = Number(bitLen & 0xffffffffn);
        const high = Number((bitLen >> 32n) & 0xffffffffn);
        const dv = new DataView(pad.buffer);
        dv.setUint32(pad.length - 8, littleEndian ? low : high, littleEndian);
        dv.setUint32(pad.length - 4, littleEndian ? high : low, littleEndian);

        const savedTotal = this.totalBytes;
        this.update(pad);
        this.totalBytes = savedTotal;
    }
}

export class Md5Stream extends Block64Stream {
    private a0 = 0x67452301;
    private b0 = 0xefcdab89;
    private c0 = 0x98badcfe;
    private d0 = 0x10325476;
    private readonly m = new Uint32Array(16);

    protected compress(view: DataView, at: number): void {
        const m = this.m;
        for (let i = 0; i < 16; i++) {
            m[i] = view.getUint32(at + i * 4, true);
        }

        let a = this.a0;
        let b = this.b0;
        let c = this.c0;
        let d = this.d0;

        for (let i = 0; i < 64; i++) {
            let f: number;
            let g: number;
            if (i < 16) {
                f = (b & c) | (~b & d);
                g = i;
            } else if (i < 32) {
                f = (d & b) | (~d & c);
                g = (5 * i + 1) % 16;
            } else if (i < 48) {
                f = b ^ c ^ d;
                g = (3 * i + 5) % 16;
            } else {
                f = c ^ (b | ~d);
                g = (7 * i) % 16;
            }

            const temp = d;
            d = c;
            c = b;
            const sum = (a + f + (MD5_K[i] as number) + (m[g] as number)) >>> 0;
            b = (b + rotl32(sum, MD5_SHIFTS[i] as number)) >>> 0;
            a = temp;
        }

        this.a0 = (this.a0 + a) >>> 0;
        this.b0 = (this.b0 + b) >>> 0;
        this.c0 = (this.c0 + c) >>> 0;
        this.d0 = (this.d0 + d) >>> 0;
    }

    digest(): Uint8Array {
        this.appendPadding(true);

        const out = new Uint8Array(16);
        const outView = new DataView(out.buffer);
        outView.setUint32(0, this.a0, true);
        outView.setUint32(4, this.b0, true);
        outView.setUint32(8, this.c0, true);
        outView.setUint32(12, this.d0, true);
        return out;
    }
}

export class Sha1Stream extends Block64Stream {
    private h0 = 0x67452301;
    private h1 = 0xefcdab89;
    private h2 = 0x98badcfe;
    private h3 = 0x10325476;
    private h4 = 0xc3d2e1f0;
    private readonly w = new Uint32Array(80);

    protected compress(view: DataView, at: number): void {
        const w = this.w;
        for (let i = 0; i < 16; i++) {
            w[i] = view.getUint32(at + i * 4, false);
        }
        for (let i = 16; i < 80; i++) {
            w[i] = rotl32(
                (w[i - 3] as number) ^ (w[i - 8] as number) ^ (w[i - 14] as number) ^ (w[i - 16] as number),
                1
            );
        }

        let a = this.h0;
        let b = this.h1;
        let c = this.h2;
        let d = this.h3;
        let e = this.h4;

        for (let i = 0; i < 80; i++) {
            let f: number;
            let k: number;
            if (i < 20) {
                f = (b & c) | (~b & d);
                k = 0x5a827999;
            } else if (i < 40) {
                f = b ^ c ^ d;
                k = 0x6ed9eba1;
            } else if (i < 60) {
                f = (b & c) | (b & d) | (c & d);
                k = 0x8f1bbcdc;
            } else {
                f = b ^ c ^ d;
                k = 0xca62c1d6;
            }

            const temp = (rotl32(a, 5) + f + e + k + (w[i] as number)) >>> 0;
            e = d;
            d = c;
            c = rotl32(b, 30);
            b = a;
            a = temp;
        }

        this.h0 = (this.h0 + a) >>> 0;
        this.h1 = (this.h1 + b) >>> 0;
        this.h2 = (this.h2 + c) >>> 0;
        this.h3 = (this.h3 + d) >>> 0;
        this.h4 = (this.h4 + e) >>> 0;
    }

    digest(): Uint8Array {
        this.appendPadding(false);

        const out = new Uint8Array(20);
        const outView = new DataView(out.buffer);
        outView.setUint32(0, this.h0, false);
        outView.setUint32(4, this.h1, false);
        outView.setUint32(8, this.h2, false);
        outView.setUint32(12, this.h3, false);
        outView.setUint32(16, this.h4, false);
        return out;
    }
}

export class Sha256Stream extends Block64Stream {
    private readonly h = new Uint32Array([
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]);
    private readonly w = new Uint32Array(64);

    protected compress(view: DataView, at: number): void {
        const w = this.w;
        for (let i = 0; i < 16; i++) {
            w[i] = view.getUint32(at + i * 4, false);
        }
        for (let i = 16; i < 64; i++) {
            const s0 = rotr32(w[i - 15] as number, 7) ^ rotr32(w[i - 15] as number, 18) ^ ((w[i - 15] as number) >>> 3);
            const s1 = rotr32(w[i - 2] as number, 17) ^ rotr32(w[i - 2] as number, 19) ^ ((w[i - 2] as number) >>> 10);
            w[i] = ((w[i - 16] as number) + s0 + (w[i - 7] as number) + s1) >>> 0;
        }

        let a = this.h[0] as number;
        let b = this.h[1] as number;
        let c = this.h[2] as number;
        let d = this.h[3] as number;
        let e = this.h[4] as number;
        let f = this.h[5] as number;
        let g = this.h[6] as number;
        let hh = this.h[7] as number;

        for (let i = 0; i < 64; i++) {
            const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (hh + S1 + ch + (SHA256_K[i] as number) + (w[i] as number)) >>> 0;
            const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;

            hh = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        this.h[0] = ((this.h[0] as number) + a) >>> 0;
        this.h[1] = ((this.h[1] as number) + b) >>> 0;
        this.h[2] = ((this.h[2] as number) + c) >>> 0;
        this.h[3] = ((this.h[3] as number) + d) >>> 0;
        this.h[4] = ((this.h[4] as number) + e) >>> 0;
        this.h[5] = ((this.h[5] as number) + f) >>> 0;
        this.h[6] = ((this.h[6] as number) + g) >>> 0;
        this.h[7] = ((this.h[7] as number) + hh) >>> 0;
    }

    digest(): Uint8Array {
        this.appendPadding(false);

        const out = new Uint8Array(32);
        const outView = new DataView(out.buffer);
        for (let i = 0; i < 8; i++) {
            outView.setUint32(i * 4, this.h[i] as number, false);
        }
        return out;
    }
}

export class Sha512Stream {
    private readonly variant: '384' | '512';
    /** Eight 64-bit words as 32-bit halves, high half first; `w` is laid out the same way. */
    private readonly h: Int32Array;
    private readonly buf = new Uint8Array(128);
    private readonly bufView = new DataView(this.buf.buffer);
    private bufLen = 0;
    private totalBytes = 0n;
    private readonly w = new Int32Array(160);

    constructor(variant: '384' | '512' = '512') {
        this.variant = variant;
        this.h = toHalves(
            variant === '384'
                ? [
                      0xcbbb9d5dc1059ed8n,
                      0x629a292a367cd507n,
                      0x9159015a3070dd17n,
                      0x152fecd8f70e5939n,
                      0x67332667ffc00b31n,
                      0x8eb44a8768581511n,
                      0xdb0c2e0d64f98fa7n,
                      0x47b5481dbefa4fa4n
                  ]
                : [
                      0x6a09e667f3bcc908n,
                      0xbb67ae8584caa73bn,
                      0x3c6ef372fe94f82bn,
                      0xa54ff53a5f1d36f1n,
                      0x510e527fade682d1n,
                      0x9b05688c2b3e6c1fn,
                      0x1f83d9abfb41bd6bn,
                      0x5be0cd19137e2179n
                  ]
        );
    }

    /** Hashes the block that starts at `at`. */
    private compress(view: DataView, at: number): void {
        const w = this.w;
        for (let i = 0; i < 32; i++) {
            w[i] = view.getInt32(at + i * 4, false);
        }
        for (let i = 32; i < 160; i += 2) {
            const h15 = w[i - 30] as number;
            const l15 = w[i - 29] as number;
            const h2 = w[i - 4] as number;
            const l2 = w[i - 3] as number;
            const s0h = ((h15 >>> 1) | (l15 << 31)) ^ ((h15 >>> 8) | (l15 << 24)) ^ (h15 >>> 7);
            const s0l = ((l15 >>> 1) | (h15 << 31)) ^ ((l15 >>> 8) | (h15 << 24)) ^ ((l15 >>> 7) | (h15 << 25));
            const s1h = ((h2 >>> 19) | (l2 << 13)) ^ ((l2 >>> 29) | (h2 << 3)) ^ (h2 >>> 6);
            const s1l = ((l2 >>> 19) | (h2 << 13)) ^ ((h2 >>> 29) | (l2 << 3)) ^ ((l2 >>> 6) | (h2 << 26));
            const low = ((w[i - 31] as number) >>> 0) + (s0l >>> 0) + ((w[i - 13] as number) >>> 0) + (s1l >>> 0);
            w[i] = (w[i - 32] as number) + s0h + (w[i - 14] as number) + s1h + Math.floor(low / TWO_32);
            w[i + 1] = low;
        }

        const h = this.h;
        let ah = h[0] as number;
        let al = h[1] as number;
        let bh = h[2] as number;
        let bl = h[3] as number;
        let ch = h[4] as number;
        let cl = h[5] as number;
        let dh = h[6] as number;
        let dl = h[7] as number;
        let eh = h[8] as number;
        let el = h[9] as number;
        let fh = h[10] as number;
        let fl = h[11] as number;
        let gh = h[12] as number;
        let gl = h[13] as number;
        let hh = h[14] as number;
        let hl = h[15] as number;

        for (let i = 0; i < 160; i += 2) {
            const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
            const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
            const chooseH = (eh & fh) ^ (~eh & gh);
            const chooseL = (el & fl) ^ (~el & gl);
            const low1 =
                (hl >>> 0) +
                (S1l >>> 0) +
                (chooseL >>> 0) +
                ((SHA512_K_HALVES[i + 1] as number) >>> 0) +
                ((w[i + 1] as number) >>> 0);
            const temp1h =
                (hh + S1h + chooseH + (SHA512_K_HALVES[i] as number) + (w[i] as number) + Math.floor(low1 / TWO_32)) |
                0;
            const temp1l = low1 >>> 0;
            const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
            const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
            const majorityH = (ah & bh) ^ (ah & ch) ^ (bh & ch);
            const majorityL = (al & bl) ^ (al & cl) ^ (bl & cl);
            const lowE = (dl >>> 0) + temp1l;
            const lowA = temp1l + (S0l >>> 0) + (majorityL >>> 0);

            hh = gh;
            hl = gl;
            gh = fh;
            gl = fl;
            fh = eh;
            fl = el;
            eh = (dh + temp1h + Math.floor(lowE / TWO_32)) | 0;
            el = lowE | 0;
            dh = ch;
            dl = cl;
            ch = bh;
            cl = bl;
            bh = ah;
            bl = al;
            ah = (temp1h + S0h + majorityH + Math.floor(lowA / TWO_32)) | 0;
            al = lowA | 0;
        }

        this.add(0, ah, al);
        this.add(2, bh, bl);
        this.add(4, ch, cl);
        this.add(6, dh, dl);
        this.add(8, eh, el);
        this.add(10, fh, fl);
        this.add(12, gh, gl);
        this.add(14, hh, hl);
    }

    /** Adds a 64-bit value, given as halves, to the state word that starts at `i`. */
    private add(i: number, high: number, low: number): void {
        const sum = ((this.h[i + 1] as number) >>> 0) + (low >>> 0);
        this.h[i] = (this.h[i] as number) + high + Math.floor(sum / TWO_32);
        this.h[i + 1] = sum;
    }

    update(chunk: Uint8Array): void {
        this.totalBytes += BigInt(chunk.length);
        let offset = 0;
        if (this.bufLen > 0) {
            const need = 128 - this.bufLen;
            if (chunk.length < need) {
                this.buf.set(chunk, this.bufLen);
                this.bufLen += chunk.length;
                return;
            }
            this.buf.set(chunk.subarray(0, need), this.bufLen);
            this.compress(this.bufView, 0);
            this.bufLen = 0;
            offset = need;
        }
        const view = new DataView(chunk.buffer, chunk.byteOffset, chunk.length);
        while (offset + 128 <= chunk.length) {
            this.compress(view, offset);
            offset += 128;
        }
        if (offset < chunk.length) {
            const rem = chunk.subarray(offset);
            this.buf.set(rem, 0);
            this.bufLen = rem.length;
        }
    }

    digest(): Uint8Array {
        const pad = new Uint8Array(this.bufLen < 112 ? 128 - this.bufLen : 256 - this.bufLen);
        pad[0] = 0x80;
        const bitLen = this.totalBytes * 8n;
        const dv = new DataView(pad.buffer);
        dv.setBigUint64(pad.length - 16, bitLen >> 64n, false);
        dv.setBigUint64(pad.length - 8, bitLen & MASK64, false);

        const savedTotal = this.totalBytes;
        this.update(pad);
        this.totalBytes = savedTotal;

        const outHalves = this.variant === '384' ? 12 : 16;
        const out = new Uint8Array(outHalves * 4);
        const outView = new DataView(out.buffer);
        for (let i = 0; i < outHalves; i++) {
            outView.setInt32(i * 4, this.h[i] as number, false);
        }
        return out;
    }
}

export function formatDigest(bytes: Uint8Array, encoding: OutputEncoding, algo: HashAlgoId): string {
    switch (encoding) {
        case 'hex':
            return bytesToHex(bytes, false);
        case 'HEX':
            return bytesToHex(bytes, true);
        case 'base64':
            return bytesToBase64(bytes);
        case 'base64url':
            return bytesToBase64Url(bytes);
        case 'sri':
            return `${algo}-${bytesToBase64(bytes)}`;
        case 'colon': {
            const parts: string[] = [];
            for (let i = 0; i < bytes.length; i++) {
                parts.push((bytes[i] as number).toString(16).padStart(2, '0').toUpperCase());
            }
            return parts.join(':');
        }
    }
}

export function decodeInputBytes(raw: string, encoding: InputEncoding, newlineMode: NewlineMode): Uint8Array {
    if (encoding === 'hex') {
        const clean = raw.replace(/[^0-9a-fA-F]/g, '');
        if (clean.length % 2 !== 0) {
            throw new Error('Hex input must have an even number of hex digits.');
        }
        const out = new Uint8Array(clean.length / 2);
        for (let i = 0; i < out.length; i++) {
            out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
        }
        return out;
    }

    if (encoding === 'base64') {
        const normalized = raw.trim().replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(normalized);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
            out[i] = bin.charCodeAt(i);
        }
        return out;
    }

    let text = raw;
    if (newlineMode === 'lf') text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    else if (newlineMode === 'crlf') text = text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
    else if (newlineMode === 'trim') text = text.replace(/(?:\r\n|\r|\n)+$/, '');
    return new TextEncoder().encode(text);
}

export async function hashBytesAll(bytes: Uint8Array): Promise<DigestSet> {
    const data = new Uint8Array(bytes);
    const [d256, d384, d512, d1] = await Promise.all([
        crypto.subtle.digest('SHA-256', data),
        crypto.subtle.digest('SHA-384', data),
        crypto.subtle.digest('SHA-512', data),
        crypto.subtle.digest('SHA-1', data)
    ]);

    const md5 = new Md5Stream();
    md5.update(bytes);
    const crc = new Crc32Stream();
    crc.update(bytes);

    return {
        sha256: new Uint8Array(d256),
        sha384: new Uint8Array(d384),
        sha512: new Uint8Array(d512),
        sha1: new Uint8Array(d1),
        md5: md5.digest(),
        crc32: crc.digest()
    };
}

export async function computeHmac(
    algo: 'SHA-256' | 'SHA-384' | 'SHA-512' | 'SHA-1',
    keyBytes: Uint8Array,
    msgBytes: Uint8Array
): Promise<Uint8Array> {
    const keyCopy = new Uint8Array(keyBytes);
    const msgCopy = new Uint8Array(msgBytes);
    const key = await crypto.subtle.importKey('raw', keyCopy, { name: 'HMAC', hash: algo }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, msgCopy);
    return new Uint8Array(sig);
}

export async function derivePbkdf2(
    algo: 'SHA-256' | 'SHA-384' | 'SHA-512',
    password: string,
    saltBytes: Uint8Array,
    iterations: number,
    bits: number
): Promise<Uint8Array> {
    const pwBytes = new TextEncoder().encode(password);
    const saltCopy = new Uint8Array(saltBytes);
    const baseKey = await crypto.subtle.importKey('raw', pwBytes, 'PBKDF2', false, ['deriveBits']);
    const derived = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltCopy, iterations, hash: algo },
        baseKey,
        bits
    );
    return new Uint8Array(derived);
}

export function normalizeExpectedChecksum(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(?:sha256|sha384|sha512|sha1)-/i.test(trimmed)) return trimmed;
    const firstToken = trimmed.split(/\s+/)[0] ?? '';
    return firstToken.replace(/:/g, '').toLowerCase();
}

export function matchDigestSet(
    expectedRaw: string,
    digests: DigestSet
): { matched: boolean; algo: HashAlgoId | null; format: string | null } {
    const clean = normalizeExpectedChecksum(expectedRaw);
    if (!clean) return { matched: false, algo: null, format: null };

    const algos: HashAlgoId[] = ['sha256', 'sha384', 'sha512', 'sha1', 'md5', 'crc32'];
    for (const algo of algos) {
        const bytes = digests[algo];
        const hexLower = bytesToHex(bytes, false);
        if (clean === hexLower) return { matched: true, algo, format: 'Hex' };

        const b64 = bytesToBase64(bytes);
        if (expectedRaw.trim() === b64) return { matched: true, algo, format: 'Base64' };
        if (expectedRaw.trim() === `${algo}-${b64}`) return { matched: true, algo, format: 'SRI' };
    }
    return { matched: false, algo: null, format: null };
}

export function identifyHash(raw: string): HashIdentification {
    const s = raw.trim();
    const candidates: HashIdentification['candidates'] = [];

    if (!s) {
        return { inputLength: 0, bitLength: null, encoding: 'Empty', candidates };
    }

    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(s)) {
        return {
            inputLength: s.length,
            bitLength: null,
            encoding: 'Modular Crypt Format (MCF)',
            candidates: [{ name: 'bcrypt', confidence: 'High', notes: 'Salted adaptive password hash ($2a/$2b/$2y).' }]
        };
    }

    if (/^\$argon2(id|i|d)\$/i.test(s)) {
        return {
            inputLength: s.length,
            bitLength: null,
            encoding: 'PHC String Format',
            candidates: [
                { name: 'Argon2', confidence: 'High', notes: 'Memory-hard modern password KDF (winner of PHC).' }
            ]
        };
    }

    const sriMatch = /^(sha256|sha384|sha512|sha1)-([A-Za-z0-9+/=]+)$/i.exec(s);
    if (sriMatch) {
        const algo = (sriMatch[1] as string).toUpperCase();
        return {
            inputLength: s.length,
            bitLength: algo === 'SHA256' ? 256 : algo === 'SHA384' ? 384 : algo === 'SHA512' ? 512 : 160,
            encoding: 'SRI / CSP Hash Token',
            candidates: [
                {
                    name: `${algo} (Base64 SRI / CSP)`,
                    confidence: 'High',
                    notes: 'Used in <script integrity="..."> and Content-Security-Policy headers.'
                }
            ]
        };
    }

    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(s)) {
        return {
            inputLength: s.length,
            bitLength: null,
            encoding: 'Compact JWS (Base64URL)',
            candidates: [
                { name: 'JWT (JSON Web Token)', confidence: 'High', notes: '3-part Header.Payload.Signature.' }
            ]
        };
    }

    const noColons = s.replace(/:/g, '');
    if (/^[0-9a-fA-F]+$/.test(noColons)) {
        const bits = noColons.length * 4;
        const enc = s.includes(':') ? 'Colon-Separated Hex' : 'Hexadecimal';
        if (bits === 32) {
            candidates.push({ name: 'CRC32 / Adler32', confidence: 'High', notes: '32-bit checksum (8 hex chars).' });
        } else if (bits === 128) {
            candidates.push({ name: 'MD5', confidence: 'High', notes: '128-bit digest (32 hex chars).' });
            candidates.push({ name: 'NTLM / MD4', confidence: 'Medium', notes: 'Same 128-bit hex shape.' });
            candidates.push({ name: 'UUID (no dashes)', confidence: 'Low', notes: '16-byte random identifier.' });
        } else if (bits === 160) {
            candidates.push({
                name: 'SHA-1',
                confidence: 'High',
                notes: '160-bit digest (40 hex chars, Git commit OID).'
            });
            candidates.push({ name: 'RIPEMD-160', confidence: 'Low', notes: '160-bit legacy digest.' });
        } else if (bits === 256) {
            candidates.push({ name: 'SHA-256 / HMAC-SHA256', confidence: 'High', notes: '256-bit digest (64 hex).' });
            candidates.push({ name: 'SHA3-256 / BLAKE2s-256', confidence: 'Medium', notes: '256-bit modern digest.' });
        } else if (bits === 384) {
            candidates.push({ name: 'SHA-384 / HMAC-SHA384', confidence: 'High', notes: '384-bit digest (96 hex).' });
        } else if (bits === 512) {
            candidates.push({ name: 'SHA-512 / HMAC-SHA512', confidence: 'High', notes: '512-bit digest (128 hex).' });
            candidates.push({ name: 'BLAKE2b-512 / SHA3-512', confidence: 'Medium', notes: '512-bit digest.' });
        } else {
            candidates.push({
                name: `Raw ${bits}-bit Hex`,
                confidence: 'Low',
                notes: 'Unusual bit length for standard SHA.'
            });
        }
        return { inputLength: s.length, bitLength: bits, encoding: enc, candidates };
    }

    if (/^[A-Za-z0-9+/]+={0,2}$/.test(s) && s.length % 4 === 0) {
        const approxBytes = Math.floor((s.length * 3) / 4) - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
        const bits = approxBytes * 8;
        if (bits === 128)
            candidates.push({ name: 'Base64 MD5', confidence: 'Medium', notes: '16 raw bytes in Base64.' });
        if (bits === 160)
            candidates.push({ name: 'Base64 SHA-1', confidence: 'Medium', notes: '20 raw bytes in Base64.' });
        if (bits === 256)
            candidates.push({ name: 'Base64 SHA-256', confidence: 'High', notes: '32 raw bytes in Base64.' });
        if (bits === 384)
            candidates.push({ name: 'Base64 SHA-384', confidence: 'High', notes: '48 raw bytes in Base64.' });
        if (bits === 512)
            candidates.push({ name: 'Base64 SHA-512', confidence: 'High', notes: '64 raw bytes in Base64.' });
        return { inputLength: s.length, bitLength: bits, encoding: 'Base64', candidates };
    }

    return {
        inputLength: s.length,
        bitLength: null,
        encoding: 'Unknown / Custom Text',
        candidates: [
            {
                name: 'Unrecognized Format',
                confidence: 'Low',
                notes: 'Not standard hex, Base64, SRI, bcrypt, or Argon2.'
            }
        ]
    };
}

export type SecretTokenKind = 'hex-256' | 'b64url-256' | 'hex-512' | 'csp-nonce' | 'uuid-v4';

export function generateSecretToken(kind: SecretTokenKind): string {
    if (kind === 'uuid-v4') {
        return crypto.randomUUID();
    }
    const byteLen = kind === 'hex-512' ? 64 : kind === 'csp-nonce' ? 16 : 32;
    const bytes = new Uint8Array(byteLen);
    crypto.getRandomValues(bytes);
    if (kind === 'b64url-256') {
        return bytesToBase64Url(bytes);
    }
    if (kind === 'csp-nonce') {
        return bytesToBase64(bytes);
    }
    return bytesToHex(bytes, false);
}
