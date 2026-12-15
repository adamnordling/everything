import { svgCompare, svgGrid4, svgPipeline, svgSequence, svgTriad, type Diagram } from './shared';

export const networkingItDiagrams = {
    'tcp-handshake': (): string =>
        svgSequence(
            'Client',
            'Server',
            [
                { dir: 'right', text: '1. SYN', color: 'var(--accent-brand)' },
                { dir: 'left', text: '2. SYN-ACK', color: 'var(--accent-sky)' },
                { dir: 'right', text: '3. ACK (FIN close)', color: 'var(--accent-mint)' }
            ],
            'TCP 3-way handshake'
        ),
    'tcp-udp': (): string =>
        svgCompare(
            'TCP (Reliable)',
            'Ordered + Backoff',
            'Web, DB, SSH',
            'UDP (Low Jitter)',
            'No handshake/retry',
            'DNS, VoIP, QUIC',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'http-1-2-3': (): string =>
        svgTriad(
            [
                { title: 'HTTP/1.1', sub: 'App HOL block', color: 'var(--accent-rose)' },
                { title: 'HTTP/2', sub: '1 TCP (TCP HOL)', color: 'var(--accent-amber)' },
                { title: 'HTTP/3', sub: 'QUIC over UDP', color: 'var(--accent-mint)' }
            ],
            'HTTP protocol evolution'
        ),
    'ws-sse-poll': (): string =>
        svgTriad(
            [
                { title: 'Long Poll', sub: 'Repeated HTTP', color: 'var(--text-secondary)' },
                { title: 'SSE', sub: '1-way HTTP stream', color: 'var(--accent-mint)' },
                { title: 'WebSocket', sub: '2-way full duplex', color: 'var(--accent-brand)' }
            ],
            'Real-time web transports'
        ),
    'http-401-403': (): string =>
        svgGrid4(
            [
                { title: '301 / 302', sub: 'Perm / Temp Redirect', color: 'var(--accent-sky)' },
                { title: '401 vs 403', sub: 'No Login vs Forbidden', color: 'var(--accent-amber)' },
                { title: '429', sub: 'Rate Limit Exceeded', color: 'var(--accent-rose)' },
                { title: '502 / 504', sub: 'Bad Gateway / Timeout', color: 'var(--accent-rose)' }
            ],
            'Essential HTTP status codes'
        ),
    'dns-resolution': (): string =>
        svgPipeline(
            [
                { title: 'Resolver', sub: 'Recursive', color: 'var(--accent-brand)' },
                { title: 'Root (.)', sub: 'Points TLD', color: 'var(--accent-sky)' },
                { title: 'TLD (.com)', sub: 'Points Auth', color: 'var(--accent-amber)' },
                { title: 'Auth NS', sub: 'Returns IP', color: 'var(--accent-mint)' }
            ],
            'Recursive DNS lookup chain'
        ),
    'dns-records-sec': (): string =>
        svgGrid4(
            [
                { title: 'A / AAAA', sub: 'IPv4 / IPv6 address', color: 'var(--accent-brand)' },
                { title: 'CNAME / MX', sub: 'Alias / Mail server', color: 'var(--accent-sky)' },
                { title: 'DNSSEC', sub: 'Signed (not encrypted)', color: 'var(--accent-mint)' },
                { title: 'SPF/DKIM/DMARC', sub: 'TXT email spoofing fix', color: 'var(--accent-amber)' }
            ],
            'DNS records and email security'
        ),
    'cidr-subnet': (): string =>
        svgGrid4(
            [
                { title: '/24 (254 hosts)', sub: '255.255.255.0', color: 'var(--accent-mint)' },
                { title: '/26 (62 hosts)', sub: '4 blocks per /24', color: 'var(--accent-brand)' },
                { title: '/30 (2 hosts)', sub: 'Point-to-point link', color: 'var(--accent-amber)' },
                { title: '/32 (1 host)', sub: 'Single exact route', color: 'var(--accent-sky)' }
            ],
            'CIDR subnet host counts'
        ),
    'nat-pat': (): string =>
        svgPipeline(
            [
                { title: 'LAN Hosts', sub: '192.168.x:5100', color: 'var(--accent-brand)' },
                { title: 'PAT Table', sub: 'Maps src port', color: 'var(--accent-amber)' },
                { title: '1 Public IP', sub: 'WAN:40012', color: 'var(--accent-mint)' }
            ],
            'NAT / PAT address translation'
        ),
    'vlan-trunk': (): string =>
        svgCompare(
            'L2 SWITCH (MAC)',
            '802.1Q VLAN tags',
            'ARP Spoof risk on LAN',
            'L3 ROUTER (IP)',
            'Subnets & CIDRs',
            'Breaks broadcast domain',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'bgp-vs-ospf': (): string =>
        svgTriad(
            [
                { title: 'OSPF', sub: 'Internal IGP cost', color: 'var(--accent-sky)' },
                { title: 'BGP', sub: 'Global AS routing', color: 'var(--accent-brand)' },
                { title: 'Anycast', sub: 'Nearest PoP IP', color: 'var(--accent-mint)' }
            ],
            'OSPF, BGP and Anycast'
        ),
    'dhcp-dora': (): string =>
        svgPipeline(
            [
                { title: 'Discover', sub: 'Broadcast', color: 'var(--accent-sky)' },
                { title: 'Offer', sub: 'IP lease', color: 'var(--accent-brand)' },
                { title: 'Request', sub: 'Client picks', color: 'var(--accent-amber)' },
                { title: 'Ack', sub: 'IP + DNS', color: 'var(--accent-mint)' }
            ],
            'DHCP DORA handshake'
        ),
    ports: (): string =>
        svgGrid4(
            [
                { title: '22 · 53 · 67', sub: 'SSH · DNS · DHCP', color: 'var(--accent-sky)' },
                { title: '80 · 443 · 88', sub: 'HTTP · HTTPS · Kerb', color: 'var(--accent-mint)' },
                { title: '445 · 3389', sub: 'SMB · RDP (Lateral)', color: 'var(--accent-rose)' },
                { title: '5432 · 6379', sub: 'Postgres · Redis', color: 'var(--accent-brand)' }
            ],
            'Standard network ports'
        ),
    'kerberos-flow': (): string =>
        svgPipeline(
            [
                { title: 'AS Login', sub: 'Get TGT', color: 'var(--accent-brand)' },
                { title: 'TGS Req', sub: 'Get Svc Ticket', color: 'var(--accent-amber)' },
                { title: 'Target Svc', sub: '<=5m NTP sync', color: 'var(--accent-mint)' }
            ],
            'Kerberos authentication flow'
        ),
    'saml-vs-oidc': (): string =>
        svgCompare(
            'SAML 2.0',
            'Signed XML assertions',
            'Enterprise browser SSO',
            'OIDC (OAuth2)',
            'JSON / JWT ID Token',
            'Web, Mobile & APIs',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'rbac-vs-abac': (): string =>
        svgCompare(
            'RBAC (Roles)',
            'User -> Role -> Perm',
            'Simple static teams',
            'ABAC (Attributes)',
            'Dept + Posture + Time',
            'Fine-grained policy',
            'var(--accent-brand)',
            'var(--accent-mint)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
