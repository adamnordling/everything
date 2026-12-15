import { bytesToBase64Url } from '../../core/bytes';
import { decodeResponse, encodeQuery, type DnsResponse } from './wire';

export interface Resolver {
    id: string;
    name: string;
    url: string;
    /** Sends CORS headers, so answers can be read. Others can only be timed. */
    readable: boolean;
    short: string;
    filtering: string;
    privacy: string;
    addresses: string[];
}

export const RESOLVERS: Resolver[] = [
    {
        id: 'cloudflare',
        name: 'Cloudflare',
        url: 'https://cloudflare-dns.com/dns-query',
        readable: true,
        short: 'Fast and privacy-focused.',
        filtering: 'None (1.1.1.2 blocks malware, 1.1.1.3 also adult sites)',
        privacy: 'Deletes query logs within 25 hours',
        addresses: ['1.1.1.1', '1.0.0.1']
    },
    {
        id: 'google',
        name: 'Google',
        url: 'https://dns.google/dns-query',
        readable: true,
        short: 'Huge, reliable, very widely used.',
        filtering: 'None',
        privacy: 'Temporary logs, limited long-term data',
        addresses: ['8.8.8.8', '8.8.4.4']
    },
    {
        id: 'controld',
        name: 'Control D',
        url: 'https://freedns.controld.com/p0',
        readable: true,
        short: 'Unfiltered public resolver.',
        filtering: 'None on this endpoint',
        privacy: 'No logs on the free unfiltered profile',
        addresses: ['76.76.2.0', '76.76.10.0']
    },
    {
        id: 'quad9',
        name: 'Quad9',
        url: 'https://dns.quad9.net/dns-query',
        readable: false,
        short: 'Non-profit, blocks known malicious domains.',
        filtering: 'Malware and phishing blocked',
        privacy: 'Does not store your IP address',
        addresses: ['9.9.9.9', '149.112.112.112']
    },
    {
        id: 'adguard',
        name: 'AdGuard',
        url: 'https://dns.adguard-dns.com/dns-query',
        readable: false,
        short: 'Blocks ads and trackers for every device.',
        filtering: 'Ads, trackers and malware blocked',
        privacy: 'Anonymised statistics only',
        addresses: ['94.140.14.14', '94.140.15.15']
    },
    {
        id: 'opendns',
        name: 'OpenDNS',
        url: 'https://doh.opendns.com/dns-query',
        readable: false,
        short: 'Cisco resolver with optional family filters.',
        filtering: 'Malware blocked (FamilyShield adds adult sites)',
        privacy: 'Logs queries for security analysis',
        addresses: ['208.67.222.222', '208.67.220.220']
    },
    {
        id: 'nextdns',
        name: 'NextDNS',
        url: 'https://dns.nextdns.io/dns-query',
        readable: false,
        short: 'Configurable filtering with your own profile.',
        filtering: 'None until you set up a profile',
        privacy: 'You choose the logging level',
        addresses: ['45.90.28.0', '45.90.30.0']
    },
    {
        id: 'cleanbrowsing',
        name: 'CleanBrowsing',
        url: 'https://doh.cleanbrowsing.org/doh/family-filter/',
        readable: false,
        short: 'Family-safe filtering.',
        filtering: 'Adult content and proxies blocked',
        privacy: 'Non-identifying logs only',
        addresses: ['185.228.168.168', '185.228.169.168']
    },
    {
        id: 'mullvad',
        name: 'Mullvad',
        url: 'https://dns.mullvad.net/dns-query',
        readable: false,
        short: 'No-logging DNS from the VPN provider.',
        filtering: 'None (separate ad-blocking endpoints exist)',
        privacy: 'No logs',
        addresses: ['194.242.2.2']
    }
];

export const READABLE = RESOLVERS.filter(r => r.readable);

const TIMEOUT_MS = 6000;

function request(
    resolver: Resolver,
    name: string,
    type: number,
    mode: RequestMode,
    signal?: AbortSignal
): Promise<Response> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    return fetch(`${resolver.url}?dns=${bytesToBase64Url(encodeQuery(name, type))}`, {
        mode,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/dns-message' },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
}

export async function resolve(
    resolver: Resolver,
    name: string,
    type: number,
    signal?: AbortSignal
): Promise<{ response: DnsResponse; ms: number }> {
    const t0 = performance.now();
    const res = await request(resolver, name, type, 'cors', signal);
    if (!res.ok) throw new Error(`${resolver.name} answered HTTP ${res.status}.`);
    const response = decodeResponse(await res.arrayBuffer());
    return { response, ms: performance.now() - t0 };
}

/** Round-trip time of one query in ms, or null on failure. Works for resolvers without CORS (opaque response). */
export async function ping(resolver: Resolver, name: string, signal?: AbortSignal): Promise<number | null> {
    const t0 = performance.now();
    try {
        await request(resolver, name, 1, 'no-cors', signal);
        return performance.now() - t0;
    } catch {
        return null;
    }
}
