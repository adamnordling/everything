import type { FlashcardDeck } from '../types';
import { card } from './card';

export const SECURITY_PRACTICE_DECK: FlashcardDeck = {
    id: 'sec-practice',
    category: 'security',
    categoryLabel: 'Security & Networking',
    title: 'Pentest Tools, Forensics & Compliance',
    subtitle: 'Hands-on security and the rules employers have to follow',
    cards: [
        card(
            'sec-practice-1',
            'Pentest',
            'Phases of a penetration test',
            'Scope and written authorisation, reconnaissance, scanning, exploitation, post-exploitation, report with fixes. Never start without the authorisation.',
            ['Scope', 'Test', 'Report']
        ),
        card(
            'sec-practice-2',
            'Pentest',
            'What do nmap -sS, -sV and -p- do?',
            '-sS: half open TCP SYN scan. -sV: detect service versions. -p-: scan all 65535 ports instead of the common 1000.',
            ['SYN', 'Version', 'All ports']
        ),
        card(
            'sec-practice-3',
            'Pentest',
            'What is an intercepting proxy such as Burp Suite for?',
            'It sits between browser and server so you can read, change and replay requests, to test authorisation and input handling that the UI would hide.',
            ['Browser', 'Proxy', 'Server']
        ),
        card(
            'sec-practice-4',
            'Pentest',
            'Reverse shell vs bind shell',
            'Reverse: the target connects out to the attacker, which usually passes inbound firewalls. Bind: the target listens and the attacker connects in. Egress filtering counters the first.',
            ['Target', 'Connect', 'Listener']
        ),
        card(
            'sec-practice-5',
            'Forensics',
            'What is the order of volatility?',
            'Collect what disappears first: CPU and memory, then network state and processes, then disk, then logs and backups held elsewhere.',
            ['Memory', 'Disk', 'Backups']
        ),
        card(
            'sec-practice-6',
            'Forensics',
            'What is chain of custody and why hash evidence?',
            'A record of who handled evidence and when. A hash taken at collection proves the copy has not changed since.',
            ['Image', 'Hash', 'Record']
        ),
        card(
            'sec-practice-7',
            'Tools',
            'tcpdump / Wireshark vs dig: what do you use each for?',
            'tcpdump and Wireshark capture and inspect packets. dig queries DNS: dig example.com MX shows the records and which server answered.',
            ['Capture', 'Inspect', 'Resolve']
        ),
        card(
            'sec-practice-8',
            'Wireless',
            'WPA2 vs WPA3',
            'WPA3 uses SAE, which resists offline guessing from a captured handshake and gives forward secrecy. WPA2-Personal handshakes can be captured and cracked offline.',
            ['Handshake', 'SAE', 'Secrecy']
        ),
        card(
            'sec-practice-9',
            'VPN',
            'IPsec vs WireGuard vs TLS VPN',
            'IPsec: network layer, mature and complex. WireGuard: small modern protocol over UDP. TLS VPN: runs over HTTPS ports, so it passes most firewalls.',
            ['IPsec', 'WireGuard', 'TLS']
        ),
        card(
            'sec-practice-10',
            'Compliance',
            'GDPR: how fast must a personal data breach be reported?',
            'To the supervisory authority (IMY in Sweden) within 72 hours of becoming aware, unless risk to people is unlikely. Tell the affected people too if the risk is high.',
            ['Detect', 'Assess', '72 h']
        ),
        card(
            'sec-practice-11',
            'Compliance',
            'What is NIS2 and what are its reporting deadlines?',
            'The EU directive on cybersecurity for essential and important entities, with management accountability. Significant incidents: early warning in 24 h, notification in 72 h, final report within a month.',
            ['24 h', '72 h', '1 month']
        ),
        card(
            'sec-practice-12',
            'Compliance',
            'What is ISO/IEC 27001?',
            'A certifiable standard for an information security management system: assess risk, choose controls (Annex A has 93 in the 2022 version), audit and keep improving.',
            ['Risk', 'Controls', 'Audit']
        )
    ]
};
