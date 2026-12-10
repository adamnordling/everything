import { describe, expect, it } from 'vitest';
import {
    aggregate,
    classify,
    compressV6,
    fmtV4,
    lastOf,
    maskOf,
    networkOf,
    parseCidr,
    parseIp,
    parseIpv4,
    parseIpv6,
    splitBlock,
    vlsm,
    type Block,
    type Cidr
} from './net';

function cidr(text: string): Cidr {
    const result = parseCidr(text);
    if (!result.ok) throw new Error(result.error);
    return result.value;
}

const show = (blocks: Block[]): string[] => blocks.map(b => `${fmtV4(b.n)}/${b.prefix}`);

describe('subnet maths', () => {
    it('finds network, broadcast and mask', () => {
        const c = cidr('192.168.1.10/24');
        expect(fmtV4(networkOf(c))).toBe('192.168.1.0');
        expect(fmtV4(lastOf(c))).toBe('192.168.1.255');
        expect(fmtV4(maskOf(4, 24))).toBe('255.255.255.0');
    });

    it('accepts a dotted mask or a wildcard', () => {
        expect(cidr('10.0.0.1 255.255.0.0').prefix).toBe(16);
        expect(cidr('10.0.0.1/0.0.0.255').prefix).toBe(24);
    });

    it('rejects what is not an address', () => {
        expect(parseIpv4('256.1.1.1')).toBeNull();
        expect(parseIpv4('01.1.1.1')).toBeNull();
        expect(parseCidr('10.0.0.1/33').ok).toBe(false);
        expect(parseCidr('10.0.0.1 255.0.255.0').ok).toBe(false);
    });

    it('shortens IPv6 the RFC 5952 way', () => {
        const n = parseIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329');
        expect(n === null ? '' : compressV6(n)).toBe('2001:db8::ff00:42:8329');
    });

    it('knows private from public', () => {
        const name = (ip: string): string => {
            const parsed = parseIp(ip);
            return parsed ? classify(parsed).name : '';
        };
        expect(name('172.31.255.255')).toContain('Private');
        expect(name('172.32.0.0')).toContain('Public');
    });

    it('splits and merges blocks', () => {
        const parent = cidr('192.168.1.0/24');
        expect(show(splitBlock(parent, 26, 10).blocks)).toEqual([
            '192.168.1.0/26',
            '192.168.1.64/26',
            '192.168.1.128/26',
            '192.168.1.192/26'
        ]);
        const halves = ['192.168.1.0/25', '192.168.1.128/25'].map(text => {
            const c = cidr(text);
            return [networkOf(c), lastOf(c)] as [bigint, bigint];
        });
        expect(show(aggregate(4, halves))).toEqual(['192.168.1.0/24']);
    });

    it('plans the largest subnet first', () => {
        const result = vlsm(cidr('192.168.1.0/24'), [
            { name: 'small', hosts: 50 },
            { name: 'big', hosts: 100 }
        ]);
        if (!result.ok) throw new Error(result.error);
        expect(show(result.rows.map(r => r.block))).toEqual(['192.168.1.0/25', '192.168.1.128/26']);
        expect(result.freeCount).toBe(64n);
    });
});
