import type { FlashcardDeck } from '../types';

export const NETWORKING_IT_DECK: FlashcardDeck = {
    id: 'sec-net',
    category: 'security',
    categoryLabel: 'Security & Networking',
    title: 'Networking, Protocols & Enterprise IT',
    subtitle: 'DNS, TCP/QUIC, BGP/VLANs, CIDR, Active Directory, Kerberos & SSO',
    cards: [
        {
            id: 'nt-1',
            topic: 'TCP/IP',
            prompt: 'TCP 3-Way Handshake vs Graceful 4-Way Teardown (`FIN` / `TIME_WAIT`)',
            answer: 'Connect: `SYN -> SYN-ACK -> ACK`. Close: `FIN -> ACK -> FIN -> ACK`. `TIME_WAIT` (~60s) prevents delayed stale packets from colliding with a new socket on the same port.',
            visual: { type: 'diagram', diagram: 'tcp-handshake' }
        },
        {
            id: 'nt-2',
            topic: 'TCP/IP',
            prompt: 'TCP vs UDP: reliability, congestion control & real-world uses',
            answer: 'TCP guarantees ordered delivery, flow control & congestion backoff. UDP sends fire-and-forget datagrams with zero handshake overhead—used for DNS (53), VoIP/games, and QUIC/HTTP3.',
            visual: { type: 'diagram', diagram: 'tcp-udp' }
        },
        {
            id: 'nt-3',
            topic: 'HTTP',
            prompt: 'HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC): why did HTTP/3 move to UDP?',
            answer: 'HTTP/1.1 suffers application HOL blocking. HTTP/2 multiplexes streams over 1 TCP socket—meaning 1 lost packet still stalls ALL streams (TCP HOL). HTTP/3 uses QUIC over UDP so streams are independent.',
            visual: { type: 'diagram', diagram: 'http-1-2-3' }
        },
        {
            id: 'nt-4',
            topic: 'HTTP',
            prompt: 'WebSockets vs Server-Sent Events (SSE) vs Long Polling',
            answer: 'Long Polling: repeated HTTP requests. SSE: lightweight 1-way server-to-client HTTP stream with auto-reconnect (great for LLM token streaming). WebSockets: full-duplex bidirectional socket.',
            visual: { type: 'diagram', diagram: 'ws-sse-poll' }
        },
        {
            id: 'nt-5',
            topic: 'HTTP',
            prompt: 'HTTP Status Codes: `301` vs `302`, `401` vs `403`, `429`, `502` vs `503` vs `504`',
            answer: '301 perm / 302 temp redirect · 401 unauthenticated / 403 forbidden · 429 rate limited · 502 Bad Gateway (upstream crashed/garbage) · 503 Unavailable · 504 Gateway Timeout.',
            visual: { type: 'diagram', diagram: 'http-401-403' }
        },
        {
            id: 'nt-6',
            topic: 'DNS',
            prompt: 'Full Recursive DNS Resolution Chain when cache misses',
            answer: 'Browser/OS cache ➔ Recursive Resolver (ISP/1.1.1.1) ➔ Root Server (`.`) ➔ TLD Server (`.com`) ➔ Authoritative Nameserver ➔ returns IP.',
            visual: { type: 'diagram', diagram: 'dns-resolution' }
        },
        {
            id: 'nt-7',
            topic: 'DNS',
            prompt: 'DNS Records: `A` vs `AAAA` vs `CNAME` vs `MX` vs `TXT` (SPF/DKIM/DMARC)',
            answer: 'A=IPv4, AAAA=IPv6, CNAME=alias (cannot coexist with root apex records), MX=mail server, TXT=domain verification & email auth (SPF allowed IPs, DKIM sig, DMARC policy).',
            visual: { type: 'diagram', diagram: 'dns-records-sec' }
        },
        {
            id: 'nt-8',
            topic: 'DNS',
            prompt: 'What does **DNSSEC** actually protect against (and what does it NOT protect)?',
            answer: 'DNSSEC cryptographically signs DNS records to stop cache poisoning & forged IPs. It does NOT encrypt DNS queries—use **DoH / DoT** for query privacy.',
            visual: { type: 'diagram', diagram: 'dns-records-sec' }
        },
        {
            id: 'nt-9',
            topic: 'Addressing',
            prompt: 'CIDR Subnetting quick math: how many usable hosts in `/24`, `/26`, `/30`, and `/32`?',
            answer: 'Usable hosts = `2^(32 - prefix) - 2` (network + broadcast). `/24` = 254, `/26` = 62, `/30` = 2 (point-to-point link), `/32` = 1 single host route.',
            visual: { type: 'diagram', diagram: 'cidr-subnet' }
        },
        {
            id: 'nt-10',
            topic: 'Addressing',
            prompt: 'What are the RFC 1918 private IPv4 ranges and what does **NAT / PAT** do?',
            answer: 'Private ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. PAT (NAT overload) maps many private LAN IPs onto 1 public IP using unique source ports in a state table.',
            visual: { type: 'diagram', diagram: 'nat-pat' }
        },
        {
            id: 'nt-11',
            topic: 'L2 / L3',
            prompt: 'Switch (Layer 2 MAC + VLAN 802.1Q) vs Router (Layer 3 IP + Subnet)',
            answer: 'Switches forward frames by MAC inside a broadcast domain; 802.1Q VLAN tags isolate networks on shared trunks. Routers route IP packets between different subnets/networks.',
            visual: { type: 'diagram', diagram: 'vlan-trunk' }
        },
        {
            id: 'nt-12',
            topic: 'L2 / L3',
            prompt: 'ARP (Address Resolution Protocol) & why ARP Spoofing works on local LANs',
            answer: 'ARP broadcasts "Who has IP X?" to learn its Layer 2 MAC address. Because ARP is stateless/unauthenticated, an attacker can send fake ARP replies claiming to be the default gateway (MITM).',
            visual: { type: 'diagram', diagram: 'vlan-trunk' }
        },
        {
            id: 'nt-13',
            topic: 'Routing',
            prompt: 'OSPF (IGP) vs BGP (EGP) vs Anycast routing',
            answer: 'OSPF finds fastest intra-organization paths using link-state cost. BGP exchanges Autonomous System (AS) prefixes across the global internet by policy. Anycast announces the SAME IP from many global PoPs so BGP routes users to the nearest edge.',
            visual: { type: 'diagram', diagram: 'bgp-vs-ospf' }
        },
        {
            id: 'nt-14',
            topic: 'Network',
            prompt: 'How does **DHCP (DORA)** assign an IP address to a new machine?',
            answer: '1. Discover (client broadcast) ➔ 2. Offer (IP + lease) ➔ 3. Request (client accepts) ➔ 4. Acknowledge (server commits IP, subnet mask, gateway, DNS).',
            visual: { type: 'diagram', diagram: 'dhcp-dora' }
        },
        {
            id: 'nt-15',
            topic: 'Ports',
            prompt: 'Must-know ports: SSH, DNS, DHCP, HTTP/S, Kerberos, SMB, RDP, Postgres, Redis',
            answer: '22 SSH · 53 DNS · 67/68 DHCP · 80/443 HTTP/S · 88 Kerberos · 445 SMB · 3389 RDP · 5432 Postgres · 6379 Redis.',
            visual: { type: 'diagram', diagram: 'ports' }
        },
        {
            id: 'nt-16',
            topic: 'Enterprise IT',
            prompt: 'Active Directory vs LDAP vs Entra ID (Azure AD): how do they relate?',
            answer: "Active Directory is Microsoft's on-prem directory + Kerberos/GPO domain controller. LDAP (389/636) is the query protocol used to read/write directories. Entra ID is cloud IAM (OIDC/SAML/OAuth2).",
            visual: { type: 'diagram', diagram: 'kerberos-flow' }
        },
        {
            id: 'nt-17',
            topic: 'Enterprise IT',
            prompt: 'Walk through **Kerberos Authentication** (KDC, TGT, TGS) & why clock sync matters',
            answer: '1. Client auths to AS ➔ gets **TGT** encrypted with `krbtgt` key. 2. Presents TGT to TGS ➔ gets Service Ticket for target server. 3. Sends Service Ticket to server. Requires <=5 min NTP clock skew to block replays.',
            visual: { type: 'diagram', diagram: 'kerberos-flow' }
        },
        {
            id: 'nt-18',
            topic: 'Enterprise IT',
            prompt: 'SAML 2.0 vs OIDC (OpenID Connect) for Enterprise SSO',
            answer: 'SAML 2.0 uses signed XML assertions over browser redirects (classic enterprise apps). OIDC sits on top of OAuth 2.0 using lightweight JSON/JWT ID Tokens (modern web, mobile & APIs).',
            visual: { type: 'diagram', diagram: 'saml-vs-oidc' }
        },
        {
            id: 'nt-19',
            topic: 'Enterprise IT',
            prompt: 'Authentication (AuthN) vs Authorization (AuthZ): **RBAC** vs **ABAC**',
            answer: 'AuthN verifies identity; AuthZ verifies permissions. RBAC assigns permissions to static Roles (`admin`, `editor`). ABAC evaluates dynamic Attributes (department, clearance, device posture, time).',
            visual: { type: 'diagram', diagram: 'rbac-vs-abac' }
        },
        {
            id: 'nt-20',
            topic: 'Troubleshooting',
            prompt: 'How do `traceroute` (`tracert`) and `mtr` discover every router hop along a path?',
            answer: 'Sends packets with incrementing IP TTL (`1, 2, 3...`). Each router decrements TTL to `0`, drops the packet, and sends back an ICMP `Time Exceeded` message revealing its IP & latency.',
            visual: { type: 'diagram', diagram: 'bgp-vs-ospf' }
        },
        {
            id: 'nt-21',
            topic: 'Troubleshooting',
            prompt: 'Path MTU Discovery & why VPNs sometimes cause "certain websites hang after loading headers"',
            answer: "VPN headers shrink max packet payload below 1500B. If a router drops oversized `DF` (Don't Fragment) packets and a firewall blocks ICMP `Fragmentation Needed`, TLS handshakes silently hang.",
            visual: { type: 'diagram', diagram: 'tcp-udp' }
        },
        {
            id: 'nt-22',
            topic: 'Network Sec',
            prompt: 'Stateful Firewall vs Next-Gen Firewall (NGFW) vs WAF',
            answer: 'Stateful tracks L3/L4 connection state (`ESTABLISHED`). NGFW adds L7 app inspection & IPS signatures. WAF sits specifically in front of HTTP/S apps to block SQLi, XSS, and bots.',
            visual: { type: 'diagram', diagram: 'lb-l4-l7' }
        }
    ]
};
