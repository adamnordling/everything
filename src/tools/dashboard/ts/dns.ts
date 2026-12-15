import { el, writeClipboard } from '../../../core/dom';
/**
 * DNS resolver detection for the telemetry card.
 * The browser looks up a unique throwaway hostname; the answering service reports which resolver asked.
 */

interface DnsProvider {
    name: string;
    match: RegExp;
    blurb: string;
    filtering: string;
    privacy: string;
    protocols: string;
    v4: string[];
    v6: string[];
}

export const PROVIDERS: DnsProvider[] = [
    {
        name: 'Cloudflare 1.1.1.1',
        match: /cloudflare/i,
        blurb: 'One of the fastest public resolvers, run by Cloudflare.',
        filtering: 'None by default. 1.1.1.2 blocks malware, 1.1.1.3 also blocks adult content.',
        privacy: 'Privacy-focused: does not sell data and deletes query logs within 25 hours.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['1.1.1.1', '1.0.0.1'],
        v6: ['2606:4700:4700::1111', '2606:4700:4700::1001']
    },
    {
        name: 'Google Public DNS',
        match: /google/i,
        blurb: 'Fast, reliable and very widely used.',
        filtering: 'None.',
        privacy: 'Logs queries temporarily and keeps limited data longer for diagnostics.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['8.8.8.8', '8.8.4.4'],
        v6: ['2001:4860:4860::8888', '2001:4860:4860::8844']
    },
    {
        name: 'Quad9',
        match: /quad9|woodynet|packet clearing/i,
        blurb: 'Non-profit resolver based in Switzerland.',
        filtering: 'Blocks known malicious domains. An unfiltered variant exists at 9.9.9.10.',
        privacy: 'Does not store your IP address; supports DNSSEC.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['9.9.9.9', '149.112.112.112'],
        v6: ['2620:fe::fe', '2620:fe::9']
    },
    {
        name: 'OpenDNS (Cisco)',
        match: /opendns|cisco/i,
        blurb: 'Long-running resolver from Cisco with optional account-based filtering.',
        filtering: 'Phishing and malware protection; FamilyShield (208.67.222.123) blocks adult content.',
        privacy: 'Logs queries for accounts that use its dashboard features.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['208.67.222.222', '208.67.220.220'],
        v6: ['2620:119:35::35', '2620:119:53::53']
    },
    {
        name: 'AdGuard DNS',
        match: /adguard/i,
        blurb: 'Blocks ads, trackers and malicious domains for every app on the device or network.',
        filtering: 'Ads and trackers blocked by default. Unfiltered: 94.140.14.140.',
        privacy: 'Does not keep IP addresses or full query logs, only anonymous statistics.',
        protocols: 'DoH, DoT, DoQ, plain DNS',
        v4: ['94.140.14.14', '94.140.15.15'],
        v6: ['2a10:50c0::ad1:ff', '2a10:50c0::ad2:ff']
    },
    {
        name: 'NextDNS',
        match: /nextdns/i,
        blurb: 'Configurable DNS firewall: you choose the blocklists and see analytics for your own queries.',
        filtering: 'Custom per profile (ads, trackers, malware, adult, per-domain rules).',
        privacy: 'Logging and retention are chosen in your own profile.',
        protocols: 'DoH, DoT, DoQ',
        v4: ['Your personal address from my.nextdns.io'],
        v6: []
    },
    {
        name: 'CleanBrowsing',
        match: /cleanbrowsing/i,
        blurb: 'Filtering resolver aimed at families and schools.',
        filtering: 'Family (185.228.168.168) blocks adult and proxy sites; Security (185.228.168.9) blocks malware.',
        privacy: 'Does not sell data.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['185.228.168.9', '185.228.169.9'],
        v6: ['2a0d:2a00:1::2', '2a0d:2a00:2::2']
    },
    {
        name: 'Control D',
        match: /control ?d|windscribe/i,
        blurb: 'Customizable filtering resolver with optional traffic redirection.',
        filtering: 'Unfiltered 76.76.2.0; malware 76.76.2.1; ads and trackers 76.76.2.2.',
        privacy: 'No-logs option available.',
        protocols: 'DoH, DoT, DoQ, plain DNS',
        v4: ['76.76.2.0', '76.76.10.0'],
        v6: ['2606:1a40::', '2606:1a40:1::']
    },
    {
        name: 'Mullvad DNS',
        match: /mullvad|31173/i,
        blurb: 'Public resolver from the Mullvad VPN provider.',
        filtering: 'None by default. The adblock variant is 194.242.2.3.',
        privacy: 'No-logs policy.',
        protocols: 'DoH, DoT',
        v4: ['194.242.2.2'],
        v6: ['2a07:e340::2']
    },
    {
        name: 'Yandex DNS',
        match: /yandex/i,
        blurb: 'Public resolver operated by Yandex.',
        filtering: 'Basic 77.88.8.8; Safe 77.88.8.88; Family 77.88.8.7.',
        privacy: 'Operated from Russia; check its policy if that matters to you.',
        protocols: 'DoH, DoT, plain DNS',
        v4: ['77.88.8.8', '77.88.8.1'],
        v6: ['2a02:6b8::feed:0ff', '2a02:6b8:0:1::feed:0ff']
    }
];

const GENERIC = new Set([
    'communications',
    'telecom',
    'telecommunications',
    'network',
    'networks',
    'internet',
    'limited',
    'broadband',
    'services',
    'group',
    'holding',
    'company',
    'hosting',
    'online',
    'cable',
    'wireless',
    'fibre',
    'fiber',
    'mobile'
]);

export type DnsResult =
    | { kind: 'provider'; provider: DnsProvider; ip: string; geo: string }
    | { kind: 'isp'; ip: string; geo: string }
    | { kind: 'custom'; ip: string; geo: string }
    | { kind: 'unavailable' };

const isIpish = (s: unknown): s is string => typeof s === 'string' && s.length <= 64 && /^[0-9a-f.:]+$/i.test(s);

/** Words of the user's ISP name specific enough to recognise it in a resolver label. */
function ispTokens(isp: string): string[] {
    return isp
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(w => w.length >= 4 && !GENERIC.has(w));
}

export async function detectDns(userIsp: string): Promise<DnsResult> {
    try {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(
            ''
        );
        const res = await fetch(`https://${id}.edns.ip-api.com/json`, {
            cache: 'no-store',
            credentials: 'omit',
            signal: AbortSignal.timeout(7000)
        });
        if (!res.ok) return { kind: 'unavailable' };
        const data = (await res.json()) as { dns?: { ip?: unknown; geo?: unknown } };
        const ip = data.dns?.ip;
        const geo = typeof data.dns?.geo === 'string' ? data.dns.geo.slice(0, 120) : '';
        if (!isIpish(ip)) return { kind: 'unavailable' };
        const provider = PROVIDERS.find(p => p.match.test(geo));
        if (provider) return { kind: 'provider', provider, ip, geo };
        const label = geo.toLowerCase();
        if (ispTokens(userIsp).some(t => label.includes(t))) return { kind: 'isp', ip, geo };
        return { kind: 'custom', ip, geo };
    } catch {
        return { kind: 'unavailable' };
    }
}

/** Replaces a hover card's content; shared by the IP, ISP and DNS chips. */
export function fillCard(
    card: HTMLElement,
    title: string,
    blurb: string,
    rows: [string, string][] = [],
    hint = ''
): void {
    card.replaceChildren(el('strong', 'dns-title', title), el('p', 'dns-blurb', blurb));
    if (rows.length) {
        const dl = el('dl', 'dns-rows');
        for (const [k, v] of rows) {
            const row = el('div');
            row.append(el('dt', '', k), el('dd', '', v));
            dl.appendChild(row);
        }
        card.appendChild(dl);
    }
    if (hint) card.appendChild(el('p', 'dns-hint', hint));
}

/** Fills the DNS chip and its hover card. Resolves once detection finished. */
export async function renderDns(
    chip: HTMLElement,
    card: HTMLElement,
    userIsp: string,
    onCopy: (el: HTMLElement) => void
): Promise<void> {
    const r = await detectDns(userIsp);
    const rows: [string, string][] = [];
    let title: string;
    let blurb: string;
    let copy = '';

    if (r.kind === 'provider') {
        const p = r.provider;
        title = p.name;
        blurb = p.blurb;
        rows.push(
            ['Filtering', p.filtering],
            ['Privacy', p.privacy],
            ['Protocols', p.protocols],
            ['Addresses', [...p.v4, ...p.v6].join(' · ')],
            ['Seen by this site', `${r.ip} (${r.geo})`]
        );
        copy = [...p.v4, ...p.v6].filter(a => /^[0-9a-f.:]+$/i.test(a)).join('\n');
        chip.textContent = p.name;
    } else if (r.kind === 'isp') {
        title = 'Default (ISP) DNS';
        blurb =
            'Your network is using the DNS servers handed out by your internet provider or router. This is the standard setup and needs no configuration.';
        rows.push(
            ['Filtering', 'None, unless your ISP adds its own.'],
            ['Privacy', 'Your provider can see which domains you look up. Plain DNS is not encrypted.'],
            ['Seen by this site', `${r.ip} (${r.geo})`]
        );
        copy = r.ip;
        chip.textContent = userIsp ? `Default: ${userIsp}` : 'Default (ISP)';
    } else if (r.kind === 'custom') {
        const host = r.geo.split(' - ').pop() || '';
        // Quad9 runs many of its nodes on i3D.net and CSC/Funet, so the host name shows up instead of the brand
        const likelyQuad9 = /i3d|funet/i.test(host);
        title = likelyQuad9 ? 'Likely Quad9' : 'Custom or unrecognised DNS';
        blurb = likelyQuad9
            ? `The resolver answers from ${host}, a network that hosts Quad9 servers. If you did not set Quad9, it may be another service on the same network.`
            : 'A resolver that is not one of the well-known public services. This could be a company network, a VPN, a self-hosted resolver or a smaller provider.';
        rows.push(['Seen by this site', `${r.ip} (${r.geo || 'unknown operator'})`]);
        rows.push([
            'Note',
            likelyQuad9
                ? 'You can confirm at on.quad9.net.'
                : "Public DNS services often run their servers inside other companies' data centres, so the name shown can be the host rather than the brand."
        ]);
        copy = r.ip;
        chip.textContent = likelyQuad9 ? 'Quad9 (likely)' : host ? `Other: ${host}` : 'Custom';
    } else {
        title = 'DNS not detected';
        blurb =
            'The lookup was blocked or timed out. An ad blocker, strict network or privacy setting may be stopping the check.';
        chip.textContent = 'Unavailable';
    }

    const hint = !copy
        ? ''
        : r.kind === 'provider'
          ? "Click the DNS label to copy this provider's server addresses."
          : 'Click the DNS label to copy the resolver address.';
    fillCard(card, title, blurb, rows, hint);
    if (copy) {
        // Looked up again after a failed ISP lookup: one listener is enough, and it copies the latest
        const isWired = chip.dataset['copy'] !== undefined;
        chip.dataset['copy'] = copy;
        if (!isWired) {
            chip.addEventListener('click', () => {
                void writeClipboard(chip.dataset['copy'] ?? '').then(ok => {
                    if (ok) onCopy(chip);
                });
            });
        }
        chip.classList.add('copyable');
    }
}
