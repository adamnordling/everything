/** Minimal RFC 1035 / RFC 8484 wire-format codec: just enough to ask a DoH server and read the answer. */

export const RECORD_TYPES = {
    A: 1,
    NS: 2,
    CNAME: 5,
    SOA: 6,
    PTR: 12,
    MX: 15,
    TXT: 16,
    AAAA: 28,
    SRV: 33,
    DS: 43,
    RRSIG: 46,
    DNSKEY: 48,
    TLSA: 52,
    SVCB: 64,
    HTTPS: 65,
    CAA: 257
} as const;
export type RecordType = keyof typeof RECORD_TYPES;

const TYPE_NAME = new Map<number, string>(Object.entries(RECORD_TYPES).map(([name, id]) => [id, name]));

export const RCODES = ['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN', 'NOTIMP', 'REFUSED'];

export interface DnsRecord {
    name: string;
    type: string;
    ttl: number;
    data: string;
}

export interface DnsResponse {
    rcode: number;
    /** Resolver says the answer passed DNSSEC validation. */
    ad: boolean;
    truncated: boolean;
    answers: DnsRecord[];
    authority: DnsRecord[];
}

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export const isIPv4 = (v: string): boolean => IPV4.test(v) && v.split('.').every(p => Number(p) <= 255);
export const isIPv6 = (v: string): boolean => v.includes(':') && /^[0-9a-f:]+$/i.test(v) && v.split('::').length <= 2;

/** Turns pasted input (domain, URL, IP) into a bare ASCII host, or null when it cannot be one. */
export function normalizeHost(input: string): string | null {
    let v = input.trim();
    if (!v) return null;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) {
        try {
            v = new URL(v).hostname;
        } catch {
            return null;
        }
    } else {
        v = (v.split(/[/?#]/).at(0) ?? '').replace(/^.*@/, '');
    }
    v = v.replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (!v) return null;
    if (isIPv4(v) || isIPv6(v)) return v.toLowerCase();
    try {
        const host = new URL(`http://${v}`).hostname;
        return host.length > 0 && host.length <= 253 && host.includes('.') ? host : null;
    } catch {
        return null;
    }
}

export function expandIPv6(ip: string): string[] | null {
    const halves = ip.split('::');
    const head = halves[0] ? halves[0].split(':') : [];
    const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const fill = 8 - head.length - tail.length;
    if (halves.length === 1 ? head.length !== 8 : fill < 1) return null;
    const groups = [...head, ...Array.from({ length: halves.length === 2 ? fill : 0 }, () => '0'), ...tail];
    return groups.every(g => /^[0-9a-f]{1,4}$/i.test(g)) ? groups.map(g => g.padStart(4, '0').toLowerCase()) : null;
}

/** PTR query name for an IPv4 or IPv6 address. */
export function reverseName(ip: string): string | null {
    if (isIPv4(ip)) return `${ip.split('.').reverse().join('.')}.in-addr.arpa`;
    const groups = isIPv6(ip) ? expandIPv6(ip) : null;
    return groups ? `${Array.from(groups.join('')).reverse().join('.')}.ip6.arpa` : null;
}

export function encodeQuery(name: string, type: number): Uint8Array {
    // ID 0 keeps the request cache-friendly (RFC 8484); flags: RD + AD so validating resolvers report DNSSEC.
    const out: number[] = [0, 0, 0x01, 0x20, 0, 1, 0, 0, 0, 0, 0, 1];
    for (const label of name.split('.').filter(l => l.length > 0)) {
        if (label.length > 63) throw new Error('A label is longer than 63 characters.');
        out.push(label.length);
        for (let i = 0; i < label.length; i++) out.push(label.charCodeAt(i) & 0x7f);
    }
    out.push(0, type >> 8, type & 0xff, 0, 1);
    out.push(0, 0, 41, 0x04, 0xd0, 0, 0, 0, 0, 0, 0); // EDNS0 OPT, 1232-byte payload
    return Uint8Array.from(out);
}

export function toBase64Url(bytes: Uint8Array): string {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const ascii = (dv: DataView, pos: number, len: number): string => {
    let s = '';
    for (let i = 0; i < len; i++) s += String.fromCharCode(dv.getUint8(pos + i));
    return s;
};

const hex = (dv: DataView, pos: number, len: number): string => {
    let s = '';
    for (let i = 0; i < len; i++)
        s += dv
            .getUint8(pos + i)
            .toString(16)
            .padStart(2, '0');
    return s;
};

function readName(dv: DataView, start: number): { name: string; next: number } {
    const labels: string[] = [];
    let pos = start;
    let next = -1;
    let jumps = 0;
    for (;;) {
        const len = dv.getUint8(pos);
        if (len === 0) {
            pos += 1;
            break;
        }
        if ((len & 0xc0) === 0xc0) {
            if (next < 0) next = pos + 2;
            pos = ((len & 0x3f) << 8) | dv.getUint8(pos + 1);
            jumps += 1;
            if (jumps > 20) throw new Error('Malformed DNS name.');
            continue;
        }
        labels.push(ascii(dv, pos + 1, len));
        pos += 1 + len;
    }
    return { name: labels.length > 0 ? labels.join('.') : '.', next: next >= 0 ? next : pos };
}

function formatIPv6(dv: DataView, pos: number): string {
    const g: number[] = [];
    for (let i = 0; i < 8; i++) g.push(dv.getUint16(pos + i * 2));
    let bestStart = -1;
    let bestLen = 0;
    for (let i = 0; i < 8;) {
        if (g[i] !== 0) {
            i += 1;
            continue;
        }
        let j = i;
        while (j < 8 && g[j] === 0) j += 1;
        if (j - i > bestLen) {
            bestStart = i;
            bestLen = j - i;
        }
        i = j;
    }
    const hexG = g.map(x => x.toString(16));
    if (bestLen < 2) return hexG.join(':');
    return `${hexG.slice(0, bestStart).join(':')}::${hexG.slice(bestStart + bestLen).join(':')}`;
}

function toBase64(dv: DataView, pos: number, len: number): string {
    let bin = '';
    for (let i = 0; i < len; i++) bin += String.fromCharCode(dv.getUint8(pos + i));
    return btoa(bin);
}

function readRdata(type: number, dv: DataView, pos: number, len: number): string {
    const end = pos + len;
    switch (type) {
        case RECORD_TYPES.A:
            return `${dv.getUint8(pos)}.${dv.getUint8(pos + 1)}.${dv.getUint8(pos + 2)}.${dv.getUint8(pos + 3)}`;
        case RECORD_TYPES.AAAA:
            return formatIPv6(dv, pos);
        case RECORD_TYPES.NS:
        case RECORD_TYPES.CNAME:
        case RECORD_TYPES.PTR:
            return readName(dv, pos).name;
        case RECORD_TYPES.MX:
            return `${dv.getUint16(pos)} ${readName(dv, pos + 2).name}`;
        case RECORD_TYPES.TXT: {
            const dec = new TextDecoder();
            let text = '';
            for (let p = pos; p < end;) {
                const n = dv.getUint8(p);
                text += dec.decode(new Uint8Array(dv.buffer, dv.byteOffset + p + 1, n));
                p += 1 + n;
            }
            return text;
        }
        case RECORD_TYPES.SOA: {
            const m = readName(dv, pos);
            const r = readName(dv, m.next);
            const n = r.next;
            return `${m.name} ${r.name} serial ${dv.getUint32(n)} refresh ${dv.getUint32(n + 4)} retry ${dv.getUint32(n + 8)} expire ${dv.getUint32(n + 12)} minimum ${dv.getUint32(n + 16)}`;
        }
        case RECORD_TYPES.SRV:
            return `${dv.getUint16(pos)} ${dv.getUint16(pos + 2)} ${dv.getUint16(pos + 4)} ${readName(dv, pos + 6).name}`;
        case RECORD_TYPES.CAA: {
            const tagLen = dv.getUint8(pos + 1);
            const tag = ascii(dv, pos + 2, tagLen);
            return `${dv.getUint8(pos)} ${tag} "${ascii(dv, pos + 2 + tagLen, len - 2 - tagLen)}"`;
        }
        case RECORD_TYPES.DS:
            return `${dv.getUint16(pos)} ${dv.getUint8(pos + 2)} ${dv.getUint8(pos + 3)} ${hex(dv, pos + 4, len - 4)}`;
        case RECORD_TYPES.DNSKEY:
            return `${dv.getUint16(pos)} ${dv.getUint8(pos + 2)} ${dv.getUint8(pos + 3)} ${toBase64(dv, pos + 4, len - 4)}`;
        case RECORD_TYPES.TLSA:
            return `${dv.getUint8(pos)} ${dv.getUint8(pos + 1)} ${dv.getUint8(pos + 2)} ${hex(dv, pos + 3, len - 3)}`;
        case RECORD_TYPES.SVCB:
        case RECORD_TYPES.HTTPS: {
            const target = readName(dv, pos + 2);
            const params = target.next < end ? ` (params ${hex(dv, target.next, end - target.next)})` : '';
            return `${dv.getUint16(pos)} ${target.name}${params}`;
        }
        default:
            return hex(dv, pos, len);
    }
}

export function decodeResponse(buf: ArrayBuffer): DnsResponse {
    const dv = new DataView(buf);
    const flags = dv.getUint16(2);
    const questions = dv.getUint16(4);
    const answerCount = dv.getUint16(6);
    const authorityCount = dv.getUint16(8);
    let pos = 12;
    for (let i = 0; i < questions; i++) pos = readName(dv, pos).next + 4;

    const readSection = (n: number): DnsRecord[] => {
        const list: DnsRecord[] = [];
        for (let i = 0; i < n; i++) {
            const nm = readName(dv, pos);
            const type = dv.getUint16(nm.next);
            const ttl = dv.getUint32(nm.next + 4);
            const len = dv.getUint16(nm.next + 8);
            const rdata = nm.next + 10;
            pos = rdata + len;
            if (type === RECORD_TYPES.RRSIG) continue;
            list.push({
                name: nm.name,
                type: TYPE_NAME.get(type) ?? `TYPE${type}`,
                ttl,
                data: readRdata(type, dv, rdata, len)
            });
        }
        return list;
    };

    const answers = readSection(answerCount);
    const authority = readSection(authorityCount);
    return { rcode: flags & 0xf, ad: (flags & 0x20) !== 0, truncated: (flags & 0x200) !== 0, answers, authority };
}
