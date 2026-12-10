import { describe, expect, it } from 'vitest';
import {
    base32ToBytes,
    base64UrlToBytes,
    bytesToBase32,
    bytesToBase64,
    hexToBytes,
    utf8Bytes,
    utf8Text
} from './codec';
import { hotp } from './totp';

describe('encodings', () => {
    it('writes base64 and base32', () => {
        expect(bytesToBase64(utf8Bytes('foobar'))).toBe('Zm9vYmFy');
        expect(bytesToBase32(utf8Bytes('foobar'))).toBe('MZXW6YTBOI');
    });

    it('reads them back', () => {
        expect(utf8Text(base32ToBytes('mzxw 6ytb oi'))).toBe('foobar');
        expect(utf8Text(base64UrlToBytes('Zm9vYg'))).toBe('foob');
        expect(utf8Text(hexToBytes('0x666F6F'))).toBe('foo');
        expect(() => hexToBytes('abc')).toThrow();
    });
});

describe('2FA codes', () => {
    const secret = utf8Bytes('12345678901234567890');

    it('matches the RFC 4226 and RFC 6238 test values', async () => {
        await expect(hotp(secret, 0, 6, 'SHA-1')).resolves.toBe('755224');
        await expect(hotp(secret, 1, 6, 'SHA-1')).resolves.toBe('287082');
        await expect(hotp(secret, 1, 8, 'SHA-1')).resolves.toBe('94287082');
    });
});
