import { describe, expect, it } from 'vitest';
import {
    bytesToHex,
    computeHmac,
    derivePbkdf2,
    hashBytesAll,
    matchDigestSet,
    Sha1Stream,
    Sha256Stream,
    Sha512Stream
} from './hashCore';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('hashing', () => {
    it('matches the published digests', async () => {
        const abc = await hashBytesAll(bytes('abc'));
        expect(bytesToHex(abc.sha256)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
        expect(bytesToHex(abc.sha1)).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
        expect(bytesToHex(abc.md5)).toBe('900150983cd24fb0d6963f7d28e17f72');
        const digits = await hashBytesAll(bytes('123456789'));
        expect(bytesToHex(digits.crc32)).toBe('cbf43926');
    });

    it('streams a file in pieces to the same result as Web Crypto', async () => {
        const data = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
        for (const [stream, algorithm] of [
            [new Sha1Stream(), 'SHA-1'],
            [new Sha256Stream(), 'SHA-256'],
            [new Sha512Stream('384'), 'SHA-384'],
            [new Sha512Stream(), 'SHA-512']
        ] as const) {
            // Uneven pieces, so block boundaries fall inside them
            for (let i = 0; i < data.length; i += 77) stream.update(data.subarray(i, i + 77));
            const expected = new Uint8Array(await crypto.subtle.digest(algorithm, data));
            expect(bytesToHex(stream.digest())).toBe(bytesToHex(expected));
        }
    });

    it('signs with HMAC (RFC 4231) and derives with PBKDF2', async () => {
        const mac = await computeHmac('SHA-256', bytes('Jefe'), bytes('what do ya want for nothing?'));
        expect(bytesToHex(mac)).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
        const key = await derivePbkdf2('SHA-256', 'password', bytes('salt'), 1, 256);
        expect(bytesToHex(key)).toBe('120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b');
    });

    it('recognises an expected checksum however it is written', async () => {
        const digests = await hashBytesAll(bytes('abc'));
        const result = matchDigestSet('90:01:50:98:3C:D2:4F:B0:D6:96:3F:7D:28:E1:7F:72', digests);
        expect(result).toMatchObject({ matched: true, algo: 'md5' });
        expect(matchDigestSet('00', digests).matched).toBe(false);
    });
});
