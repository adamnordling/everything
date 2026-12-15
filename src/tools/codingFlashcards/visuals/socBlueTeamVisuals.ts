import { svgCompare, svgGrid4, svgPipeline, svgTriad, type Diagram } from './shared';

export const socBlueTeamDiagrams = {
    'zero-trust': (): string =>
        svgTriad(
            [
                { title: 'Verify Always', sub: 'Identity + Device', color: 'var(--accent-brand)' },
                { title: 'Least Priv', sub: 'JIT short tokens', color: 'var(--accent-mint)' },
                { title: 'Micro-Seg', sub: 'Assume breach', color: 'var(--accent-amber)' }
            ],
            'Zero Trust Architecture pillars'
        ),
    'stride-model': (): string =>
        svgGrid4(
            [
                { title: 'S · T', sub: 'Spoofing · Tampering', color: 'var(--accent-rose)' },
                { title: 'R · I', sub: 'Repudiation · Info Leak', color: 'var(--accent-amber)' },
                { title: 'D · E', sub: 'DoS · Priv Escalation', color: 'var(--accent-brand)' },
                { title: 'Prioritize', sub: 'KEV + EPSS + Exposure', color: 'var(--accent-mint)' }
            ],
            'STRIDE threat modeling'
        ),
    'mitre-attack': (): string =>
        svgPipeline(
            [
                { title: 'Access', sub: 'Phish / Exploit', color: 'var(--accent-amber)' },
                { title: 'Persist', sub: 'PrivEsc / Creds', color: 'var(--accent-rose)' },
                { title: 'Lateral', sub: 'SMB / RDP / SSH', color: 'var(--accent-rose)' },
                { title: 'Exfil', sub: 'C2 / Impact', color: 'var(--accent-brand)' }
            ],
            'MITRE ATT&CK kill chain'
        ),
    'ir-picerl': (): string =>
        svgPipeline(
            [
                { title: '1. Prep', sub: 'Playbooks', color: 'var(--accent-sky)' },
                { title: '2. ID', sub: 'Triage RAM', color: 'var(--accent-amber)' },
                { title: '3. Contain', sub: 'Isolate net', color: 'var(--accent-rose)' },
                { title: '4-6. Recover', sub: 'Erad + Learn', color: 'var(--accent-mint)' }
            ],
            'PICERL incident response lifecycle'
        ),
    'siem-edr': (): string =>
        svgGrid4(
            [
                { title: 'EDR', sub: 'Endpoint procs & isolate', color: 'var(--accent-mint)' },
                { title: 'NDR', sub: 'East-West net anomalies', color: 'var(--accent-sky)' },
                { title: 'SIEM', sub: 'Central log correlation', color: 'var(--accent-brand)' },
                { title: 'LotL Check', sub: 'winword -> powershell!', color: 'var(--accent-rose)' }
            ],
            'SOC detection stack'
        ),
    'win-event-ids': (): string =>
        svgGrid4(
            [
                { title: '4624 / 4625', sub: 'OK / Failed Logon', color: 'var(--accent-sky)' },
                { title: '4688 / 4672', sub: 'Process CLI / Admin', color: 'var(--accent-amber)' },
                { title: '4720 / 7045', sub: 'New User / New Svc', color: 'var(--accent-rose)' },
                { title: '1102', sub: 'Audit Log Cleared!', color: 'var(--accent-rose)' }
            ],
            'Windows security event IDs'
        ),
    'container-escape': (): string =>
        svgCompare(
            'DANGER FLAGS',
            '--privileged · UID 0',
            'Mount docker.sock',
            'HARDENED POD',
            'Non-root user',
            'Drop caps + ReadOnly',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'supply-chain-sbom': (): string =>
        svgTriad(
            [
                { title: 'SAST', sub: 'Source AST scan', color: 'var(--accent-brand)' },
                { title: 'SCA + SBOM', sub: 'npm ci + lock CVEs', color: 'var(--accent-mint)' },
                { title: 'DAST', sub: 'Probe live app', color: 'var(--accent-amber)' }
            ],
            'Supply chain security and AppSec'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
