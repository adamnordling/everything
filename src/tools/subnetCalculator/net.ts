/** IPv4/IPv6 address maths on BigInt. All parsing is strict; nothing here touches the DOM. */

export type Version = 4 | 6;

export interface Ip {
    v: Version;
    n: bigint;
}

export interface Cidr extends Ip {
    prefix: number;
    /** True when the input had no prefix and a default was applied. */
    assumed: boolean;
}

export const bitsOf = (v: Version): number => (v === 4 ? 32 : 128);
const ones = (n: number): bigint => (1n << BigInt(n)) - 1n;
export const sizeOf = (v: Version, prefix: number): bigint => 1n << BigInt(bitsOf(v) - prefix);
export const maskOf = (v: Version, prefix: number): bigint => ones(bitsOf(v)) ^ ones(bitsOf(v) - prefix);
export const networkOf = (c: { v: Version; n: bigint; prefix: number }): bigint => c.n & maskOf(c.v, c.prefix);
export const lastOf = (c: { v: Version; n: bigint; prefix: number }): bigint =>
    networkOf(c) | ones(bitsOf(c.v) - c.prefix);

// --- parsing -------------------------------------------------------------------
export function parseIpv4(s: string): bigint | null {
    const parts = s.split('.');
    if (parts.length !== 4) return null;
    let n = 0n;
    for (const p of parts) {
        // Leading zeros are ambiguous (octal in some tools), so they are rejected.
        if (!/^(0|[1-9]\d{0,2})$/.test(p)) return null;
        const v = Number(p);
        if (v > 255) return null;
        n = (n << 8n) | BigInt(v);
    }
    return n;
}

export function parseIpv6(input: string): bigint | null {
    let s = input.toLowerCase();
    const zone = s.indexOf('%');
    if (zone >= 0) s = s.slice(0, zone);
    if (!/^[0-9a-f:.]+$/.test(s) || s.includes(':::')) return null;

    let tail: number[] = [];
    const lastColon = s.lastIndexOf(':');
    if (s.includes('.')) {
        const v4 = parseIpv4(s.slice(lastColon + 1));
        if (v4 === null) return null;
        tail = [Number(v4 >> 16n), Number(v4 & 0xffffn)];
        s = `${s.slice(0, lastColon + 1)}0:0`;
    }
    const halves = s.split('::');
    if (halves.length > 2) return null;
    const groups = (h: string): string[] | null => {
        if (h === '') return [];
        const g = h.split(':');
        return g.every(x => /^[0-9a-f]{1,4}$/.test(x)) ? g : null;
    };
    const head = groups(halves[0] as string);
    const rest = halves.length === 2 ? groups(halves[1] as string) : [];
    if (!head || !rest) return null;
    let all: string[];
    if (halves.length === 2) {
        const fill = 8 - head.length - rest.length;
        if (fill < 1) return null;
        all = [...head, ...Array<string>(fill).fill('0'), ...rest];
    } else {
        all = head;
    }
    if (all.length !== 8) return null;
    if (tail.length) {
        all[6] = (tail[0] as number).toString(16);
        all[7] = (tail[1] as number).toString(16);
    }
    return all.reduce((n, g) => (n << 16n) | BigInt(parseInt(g, 16)), 0n);
}

export function parseIp(s: string): Ip | null {
    const t = s.trim();
    if (t.includes(':')) {
        const n = parseIpv6(t);
        return n === null ? null : { v: 6, n };
    }
    const n = parseIpv4(t);
    return n === null ? null : { v: 4, n };
}

/** Prefix length from a dotted mask (255.255.255.0) or wildcard (0.0.0.255). */
function prefixFromDotted(s: string): number | null {
    const n = parseIpv4(s);
    if (n === null) return null;
    for (let p = 0; p <= 32; p++) {
        if (maskOf(4, p) === n) return p;
    }
    const inv = n ^ 0xffffffffn;
    for (let p = 0; p <= 32; p++) {
        if (maskOf(4, p) === inv) return p;
    }
    return null;
}

export type ParseResult = { ok: true; value: Cidr } | { ok: false; error: string };

/** Accepts `ip`, `ip/prefix`, `ip/mask`, `ip mask`; IPv4 and IPv6. */
export function parseCidr(input: string): ParseResult {
    const text = input.trim();
    if (!text) return { ok: false, error: 'Enter an IP address or CIDR block.' };
    const m = /^(\S+?)(?:\s*\/\s*(\S+)|\s+(\d+\.\d+\.\d+\.\d+))?$/.exec(text);
    if (!m) return { ok: false, error: 'Use the form 192.168.1.0/24, 192.168.1.0 255.255.255.0 or 2001:db8::/32.' };
    const ip = parseIp(m[1] as string);
    if (!ip)
        return {
            ok: false,
            error: `"${m[1]}" is not a valid IPv${(m[1] as string).includes(':') ? '6' : '4'} address.`
        };
    const max = bitsOf(ip.v);
    const raw = m[2] || m[3];
    if (!raw) return { ok: true, value: { ...ip, prefix: ip.v === 4 ? 24 : 64, assumed: true } };
    let prefix: number | null;
    if (/^\d+$/.test(raw)) prefix = Number(raw);
    else prefix = ip.v === 4 ? prefixFromDotted(raw) : null;
    if (prefix === null)
        return { ok: false, error: `"${raw}" is not a valid prefix length or contiguous subnet mask.` };
    if (prefix > max) return { ok: false, error: `Prefix must be between 0 and ${max}.` };
    return { ok: true, value: { ...ip, prefix, assumed: false } };
}

// --- formatting ----------------------------------------------------------------
export const fmtV4 = (n: bigint): string => [24n, 16n, 8n, 0n].map(s => String((n >> s) & 255n)).join('.');

export function groupsOf(n: bigint): number[] {
    return Array.from({ length: 8 }, (_, i) => Number((n >> BigInt((7 - i) * 16)) & 0xffffn));
}

export const expandV6 = (n: bigint): string =>
    groupsOf(n)
        .map(g => g.toString(16).padStart(4, '0'))
        .join(':');

/** RFC 5952 compression: longest run of zero groups (>= 2), first on ties. */
export function compressV6(n: bigint): string {
    const g = groupsOf(n);
    let bestStart = -1;
    let bestLen = 0;
    for (let i = 0; i < 8;) {
        if (g[i] !== 0) {
            i++;
            continue;
        }
        let j = i;
        while (j < 8 && g[j] === 0) j++;
        if (j - i > bestLen) {
            bestStart = i;
            bestLen = j - i;
        }
        i = j;
    }
    const hex = g.map(x => x.toString(16));
    if (bestLen < 2) return hex.join(':');
    return `${hex.slice(0, bestStart).join(':')}::${hex.slice(bestStart + bestLen).join(':')}`;
}

export const fmtIp = (ip: Ip): string => (ip.v === 4 ? fmtV4(ip.n) : compressV6(ip.n));
export const fmtCidr = (ip: Ip, prefix: number): string => `${fmtIp(ip)}/${prefix}`;

export function fmtCount(n: bigint): string {
    const s = n.toLocaleString('en-US');
    if (n < 1n << 64n) return s;
    return `${s} (2^${n.toString(2).length - 1})`;
}

export const toBinary = (n: bigint, bits: number): string => n.toString(2).padStart(bits, '0');

// --- classification ------------------------------------------------------------
interface Range {
    cidr: string;
    name: string;
    note?: string;
}

const V4_RANGES: Range[] = [
    { cidr: '0.0.0.0/8', name: 'This network (current network)', note: 'RFC 1122' },
    { cidr: '10.0.0.0/8', name: 'Private (RFC 1918)', note: 'Not routable on the internet' },
    { cidr: '100.64.0.0/10', name: 'Carrier-grade NAT (shared address space)', note: 'RFC 6598' },
    { cidr: '127.0.0.0/8', name: 'Loopback', note: 'RFC 1122' },
    { cidr: '169.254.0.0/16', name: 'Link-local (APIPA)', note: 'RFC 3927' },
    { cidr: '172.16.0.0/12', name: 'Private (RFC 1918)', note: 'Not routable on the internet' },
    { cidr: '192.0.0.0/24', name: 'IETF protocol assignments', note: 'RFC 6890' },
    { cidr: '192.0.2.0/24', name: 'Documentation (TEST-NET-1)', note: 'RFC 5737' },
    { cidr: '192.88.99.0/24', name: '6to4 relay anycast (deprecated)', note: 'RFC 7526' },
    { cidr: '192.168.0.0/16', name: 'Private (RFC 1918)', note: 'Not routable on the internet' },
    { cidr: '198.18.0.0/15', name: 'Benchmarking', note: 'RFC 2544' },
    { cidr: '198.51.100.0/24', name: 'Documentation (TEST-NET-2)', note: 'RFC 5737' },
    { cidr: '203.0.113.0/24', name: 'Documentation (TEST-NET-3)', note: 'RFC 5737' },
    { cidr: '224.0.0.0/4', name: 'Multicast', note: 'RFC 5771' },
    { cidr: '240.0.0.0/4', name: 'Reserved (future use)', note: 'RFC 1112' },
    { cidr: '255.255.255.255/32', name: 'Limited broadcast', note: 'RFC 919' }
];

const V6_RANGES: Range[] = [
    { cidr: '::/128', name: 'Unspecified address' },
    { cidr: '::1/128', name: 'Loopback' },
    { cidr: '::ffff:0:0/96', name: 'IPv4-mapped address', note: 'RFC 4291' },
    { cidr: '64:ff9b::/96', name: 'NAT64 translation prefix', note: 'RFC 6052' },
    { cidr: '100::/64', name: 'Discard-only', note: 'RFC 6666' },
    { cidr: '2001::/32', name: 'Teredo tunnelling', note: 'RFC 4380' },
    { cidr: '2001:db8::/32', name: 'Documentation', note: 'RFC 3849' },
    { cidr: '2002::/16', name: '6to4', note: 'RFC 3056' },
    { cidr: '2000::/3', name: 'Global unicast', note: 'Publicly routable' },
    { cidr: 'fc00::/7', name: 'Unique local address (ULA)', note: 'RFC 4193, private' },
    { cidr: 'fe80::/10', name: 'Link-local', note: 'RFC 4291' },
    { cidr: 'ff00::/8', name: 'Multicast', note: 'RFC 4291' }
];

function compile(list: Range[]): { start: bigint; end: bigint; prefix: number; r: Range }[] {
    return list.map(r => {
        const p = parseCidr(r.cidr);
        if (!p.ok) throw new Error(`bad range table entry ${r.cidr}`);
        return { start: networkOf(p.value), end: lastOf(p.value), prefix: p.value.prefix, r };
    });
}
const T4 = compile(V4_RANGES);
const T6 = compile(V6_RANGES);

/** Most specific well-known range containing the address. */
export function classify(ip: Ip): { name: string; note: string } {
    const table = ip.v === 4 ? T4 : T6;
    const hit = table
        .filter(t => ip.n >= t.start && ip.n <= t.end)
        .sort((a, b) => b.prefix - a.prefix)
        .at(0);
    if (hit) return { name: hit.r.name, note: hit.r.note ?? '' };
    return ip.v === 4 ? { name: 'Public (globally routable)', note: '' } : { name: 'Reserved / unassigned', note: '' };
}

export function ipv4Class(n: bigint): string {
    const first = Number(n >> 24n);
    if (first < 128) return 'A';
    if (first < 192) return 'B';
    if (first < 224) return 'C';
    if (first < 240) return 'D (multicast)';
    return 'E (reserved)';
}

// --- reverse DNS ---------------------------------------------------------------
export function reverseName(ip: Ip, prefix?: number): string {
    if (ip.v === 4) {
        const o = fmtV4(ip.n).split('.');
        if (prefix === undefined) return `${o.reverse().join('.')}.in-addr.arpa`;
        const keep = Math.max(1, Math.floor(prefix / 8));
        return `${o.slice(0, keep).reverse().join('.')}.in-addr.arpa`;
    }
    const nibbles = expandV6(ip.n).replace(/:/g, '').split('');
    const keep = prefix === undefined ? 32 : Math.max(1, Math.floor(prefix / 4));
    return `${nibbles.slice(0, keep).reverse().join('.')}.ip6.arpa`;
}

// --- ranges, splitting, aggregation --------------------------------------------
export interface Block {
    v: Version;
    n: bigint;
    prefix: number;
}

/** Minimal list of CIDR blocks covering [start, end] inclusive. */
export function rangeToCidrs(v: Version, start: bigint, end: bigint): Block[] {
    const bits = bitsOf(v);
    const out: Block[] = [];
    let cur = start;
    while (cur <= end) {
        let k = cur === 0n ? bits : lowestBit(cur);
        while (k > 0 && cur + (1n << BigInt(k)) - 1n > end) k--;
        out.push({ v, n: cur, prefix: bits - k });
        cur += 1n << BigInt(k);
    }
    return out;
}

function lowestBit(n: bigint): number {
    let k = 0;
    while (((n >> BigInt(k)) & 1n) === 0n) k++;
    return k;
}

/** Merge overlapping or adjacent intervals, then express them as minimal CIDRs. */
export function aggregate(v: Version, intervals: [bigint, bigint][]): Block[] {
    const sorted = intervals.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const merged: [bigint, bigint][] = [];
    for (const [s, e] of sorted) {
        const last = merged.at(-1);
        if (last && s <= last[1] + 1n) {
            if (e > last[1]) last[1] = e;
        } else merged.push([s, e]);
    }
    return merged.flatMap(([s, e]) => rangeToCidrs(v, s, e));
}

export function splitBlock(parent: Block, newPrefix: number, limit: number): { blocks: Block[]; total: bigint } {
    const total = 1n << BigInt(newPrefix - parent.prefix);
    const step = sizeOf(parent.v, newPrefix);
    const base = parent.n & maskOf(parent.v, parent.prefix);
    const count = total > BigInt(limit) ? limit : Number(total);
    const blocks = Array.from({ length: count }, (_, i) => ({
        v: parent.v,
        n: base + step * BigInt(i),
        prefix: newPrefix
    }));
    return { blocks, total };
}

export interface VlsmRequest {
    name: string;
    hosts: number;
}

export interface VlsmRow {
    name: string;
    hosts: number;
    block: Block;
    usable: bigint;
}

export type VlsmResult =
    { ok: true; rows: VlsmRow[]; freeFrom: bigint | null; freeCount: bigint } | { ok: false; error: string };

/** Largest-first allocation inside an IPv4 parent block. Each subnet reserves network and broadcast addresses. */
export function vlsm(parent: Block, reqs: VlsmRequest[]): VlsmResult {
    const start = networkOf(parent);
    const end = lastOf(parent);
    const order = reqs.map((r, i) => ({ ...r, i })).sort((a, b) => b.hosts - a.hosts || a.i - b.i);
    const rows: VlsmRow[] = [];
    let cursor = start;
    for (const r of order) {
        let bits = 2;
        while ((1n << BigInt(bits)) - 2n < BigInt(r.hosts)) bits++;
        if (bits > 32 - parent.prefix)
            return { ok: false, error: `"${r.name}" needs ${r.hosts} hosts, more than the parent block can hold.` };
        const size = 1n << BigInt(bits);
        const aligned = (cursor + size - 1n) & ~(size - 1n);
        if (aligned + size - 1n > end)
            return {
                ok: false,
                error: `Out of space: "${r.name}" (${r.hosts} hosts) does not fit after the earlier subnets.`
            };
        rows.push({ name: r.name, hosts: r.hosts, block: { v: 4, n: aligned, prefix: 32 - bits }, usable: size - 2n });
        cursor = aligned + size;
    }
    return {
        ok: true,
        rows,
        freeFrom: cursor <= end ? cursor : null,
        freeCount: cursor <= end ? end - cursor + 1n : 0n
    };
}
