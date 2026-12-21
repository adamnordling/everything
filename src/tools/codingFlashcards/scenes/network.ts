import { art, cols, flow, seq, term, type Scene } from './kit';

export const NETWORK_SCENES: Record<string, Scene> = {
    'nt-1': seq(
        'Client|Server',
        '0>1 SYN',
        '1>0 SYN-ACK',
        '0>1 ACK  ‹connected›',
        '0>1 FIN  (I am done sending)',
        '1>0 ACK',
        '1>0 FIN  (me too)',
        '0>1 ACK',
        '0: ‹TIME_WAIT› ~60s, stray packets die out'
    ),
    'nt-2': seq(
        'Sender|Receiver',
        '0>1 TCP segment 1',
        '0>1 TCP segment ‹~2 lost›',
        '1>0 ACK 1: still waiting for 2',
        '0>1 TCP segment 2 again',
        '1: delivers 1, 2 ‹in order›',
        '0>1 UDP datagram A',
        '0>1 UDP datagram ‹~B lost›',
        '0>1 UDP datagram C  (‹nobody resends B›)'
    ),
    'nt-3': art(
        'HTTP/1.1: one request at a time per socket\n\n[ A........ ]→[ B ]→[ C ]\n              B and C ‹wait› behind A',
        'HTTP/2: many streams, ‹one TCP socket›\n\nA1 B1 C1 A2 B2 C2  → all interleaved',
        'HTTP/2 with one lost packet\n\nA1 ‹~B1› C1 A2 B2 C2\n     ‹TCP holds everything› until B1 returns',
        'HTTP/3: QUIC streams over ‹UDP›\n\nA  A1 A2   ✔ delivered\nB  ‹~B1› B2   ✖ only B waits\nC  C1 C2   ✔ delivered'
    ),
    'nt-4': seq(
        'Browser|Server',
        '0>1 Long poll: GET /news (held open)',
        '1>0 one answer, then the browser ‹asks again›',
        '0>1 SSE: GET /stream',
        '1>0 data: Hel',
        '1>0 data: lo  (‹server → client only›)',
        '0>1 WebSocket: Upgrade',
        '1>0 101 Switching Protocols',
        '0>1 message  ‹either side, any time›',
        '1>0 message'
    ),
    'nt-5': cols(
        'Code|What happened',
        '‹301› | Moved for good. Browsers cache it',
        '‹302› | Moved for now',
        '‹401› | Who are you? Log in',
        '‹403› | I know you. You may not',
        '‹429› | Slow down',
        '‹502› | Proxy got garbage from the upstream',
        '‹503› | Service unavailable',
        '‹504› | Upstream never answered in time'
    ),
    'nt-6': seq(
        'You|Resolver|Root .|TLD .com|Auth NS',
        '0>1 app.com?',
        '1>2 app.com?',
        '2>1 ask .com',
        '1>3 app.com?',
        '3>1 ask its NS',
        '1>4 app.com?',
        '4>1 ‹93.184.0.7›',
        '1>0 ‹93.184.0.7› (cached by TTL)'
    ),
    'nt-7': term(
        '$ dig app.com A +short',
        '93.184.0.7          # ‹A›: IPv4',
        '$ dig app.com AAAA +short',
        '2606:2800::1        # ‹AAAA›: IPv6',
        '$ dig www.app.com CNAME +short',
        'app.com.            # ‹CNAME›: alias',
        '$ dig app.com MX +short',
        '10 mail.app.com.    # ‹MX›: mail server',
        '$ dig app.com TXT +short',
        '"v=spf1 ip4:93.184.0.9 -all"   # ‹TXT›'
    ),
    'nt-8': seq(
        'You|Resolver|DNS zone',
        '1>2 app.com?',
        '2>1 93.184.0.7 + ‹signature›',
        '1: signature verified against parent chain ✔',
        '1: forged answer ‹~6.6.6.6› fails the check',
        '0>1 your query is still ‹plain text›',
        '0>1 DoH / DoT: ‹now encrypted›'
    ),
    'nt-9': cols(
        'Prefix|Addresses|Usable hosts',
        '/24 | 256 | ‹254›',
        '/26 | 64 | ‹62›',
        '/30 | 4 | ‹2›  (two routers)',
        '/32 | 1 | ‹1›  (one host route)'
    ),
    'nt-10': seq(
        'LAN hosts|NAT router|Internet',
        '0>1 192.168.0.10:5000 → web',
        '1: table: ‹:40001› = .10:5000',
        '1>2 203.0.113.5:‹40001› → web',
        '0>1 192.168.0.11:5000 → web',
        '1: table: ‹:40002› = .11:5000',
        '1>2 203.0.113.5:‹40002› → web',
        '2>1 reply to :40001',
        '1>0 forwarded to ‹192.168.0.10›'
    ),
    'nt-11': art(
        'Same VLAN 10: the switch reads ‹MAC› only\n\nPC-A ──▶ [switch] ──▶ PC-B',
        'VLAN 20 cannot hear VLAN 10\n\n[switch]  VLAN10: PC-A PC-B\n          VLAN20: ‹~PC-C unreachable›',
        'Trunk carries both, tagged ‹802.1Q›\n\n[switch] ══[10|frame][20|frame]══ [router]',
        'Between subnets the ‹router› reads IP\n\nPC-A ─▶ [switch] ─▶ [router] ─▶ [switch] ─▶ PC-C'
    ),
    'nt-12': seq(
        'Victim|Attacker|Gateway',
        '0>2 broadcast: who has 192.168.0.1?',
        '2>0 it is me, MAC aa:aa',
        '1>0 ‹unasked›: 192.168.0.1 is at MAC ‹ee:ee›',
        '0: believes it, no way to verify',
        '0>1 all traffic now goes to the attacker',
        '1>2 forwarded on: ‹man in the middle›'
    ),
    'nt-13': art(
        'OSPF: inside one company, lowest cost wins\n\nA ──10── B ──10── D     cost 20 ‹✔›\nA ──50── C ──10── D     cost 60',
        'BGP: between networks (AS), policy wins\n\nAS100 ─▶ AS200 ─▶ AS300\n  “I can reach 93.184.0.0/16”',
        'Anycast: same IP announced twice\n\nStockholm user ─▶ ‹1.1.1.1 (Stockholm)›\nTokyo user     ─▶ ‹1.1.1.1 (Tokyo)›'
    ),
    'nt-14': seq(
        'New PC|DHCP server',
        '0>1 ‹D›iscover (broadcast): anyone?',
        '1>0 ‹O›ffer: 192.168.0.42',
        '0>1 ‹R›equest: I take .42',
        '1>0 ‹A›ck: yours, lease 24h',
        '0: has IP, mask, gateway, DNS'
    ),
    'nt-15': term(
        '$ ss -tlnp',
        ':‹22›    sshd          # SSH',
        ':‹53›    named         # DNS',
        ':‹80› :‹443› nginx       # HTTP / HTTPS',
        ':‹88›    kdc           # Kerberos',
        ':‹445›   smbd          # SMB',
        ':‹3389›  rdp           # Remote Desktop',
        ':‹5432›  postgres',
        ':‹6379›  redis',
        '# DHCP is UDP ‹67› (server) and ‹68› (client)'
    ),
    'nt-16': flow(
        '‹Active Directory› | on-prem users, computers, GPO, Kerberos',
        '‹LDAP› 389 / 636 | the language used to query that directory',
        'Sync agent | copies identities to the cloud',
        '‹Entra ID› | cloud identity: OAuth, OIDC, SAML, no Kerberos domain'
    ),
    'nt-17': seq(
        'Client|KDC (AS)|KDC (TGS)|File server',
        '0>1 I am anna (timestamp, encrypted)',
        '1>0 ‹TGT›, sealed with krbtgt key',
        '0>2 TGT: I want the file server',
        '2>0 ‹service ticket›',
        '0>3 here is my ticket',
        '3>0 access granted, password never sent',
        '0: clock off by ‹>5 min› → all rejected'
    ),
    'nt-18': cols(
        '|SAML 2.0|OIDC',
        'Token | signed ‹XML› assertion | ‹JWT› ID token',
        'Built on | its own spec | OAuth 2.0',
        'Travels | browser redirect / POST | code + back channel',
        'Typical | older enterprise apps | web, mobile, APIs'
    ),
    'nt-19': flow(
        'AuthN: ‹who are you?› | password + passkey → anna',
        'AuthZ: ‹what may you do?› | checked on every request',
        'RBAC | anna has role editor → may edit',
        'ABAC | editor AND dept=HR AND office hours AND managed laptop'
    ),
    'nt-20': seq(
        'You|Router 1|Router 2|Target',
        '0>1 packet ‹TTL=1›',
        '1>0 time exceeded: I am R1, 2 ms',
        '0>2 packet ‹TTL=2›',
        '2>0 time exceeded: I am R2, 9 ms',
        '0>3 packet ‹TTL=3›',
        '3>0 reply: ‹destination reached›'
    ),
    'nt-21': seq(
        'Server|VPN router|You',
        '2>0 small handshake packets fit ✔',
        '0>1 1500 B packet, ‹Don’t Fragment›',
        '1: VPN only fits 1420 B, drops it',
        '1>0 ICMP “too big, use 1420”',
        '0: firewall ‹~blocks that ICMP›',
        '0>1 resends 1500 B again… page ‹hangs›',
        '1: fix: clamp MSS, or allow the ICMP'
    ),
    'nt-22': cols(
        'Firewall|Looks at|Stops',
        'Stateful | IP, port, ‹connection state› | unsolicited inbound',
        'NGFW | + which ‹app›, IPS signatures | known exploits, risky apps',
        'WAF | ‹HTTP› requests to one web app | SQLi, XSS'
    )
};
