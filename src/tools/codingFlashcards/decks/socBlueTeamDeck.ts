import type { FlashcardDeck } from '../types';

export const SOC_BLUE_TEAM_DECK: FlashcardDeck = {
    id: 'sec-soc-blue',
    category: 'security',
    categoryLabel: 'Security & Networking',
    title: 'SOC, Blue Team & Incident Response',
    subtitle: 'Zero Trust, STRIDE, MITRE ATT&CK, PICERL, SIEM/EDR, Windows logs & supply chain',
    cards: [
        {
            id: 'sc-1',
            topic: 'Architecture',
            prompt: 'Castle-and-Moat Perimeter vs **Zero Trust Architecture (ZTA)**',
            answer: 'Never trust implicitly based on LAN IP or VPN! Verify every user, device posture, and service-to-service request explicitly (`mTLS` + short-lived tokens) with least-privilege micro-segmentation.',
            visual: { type: 'diagram', diagram: 'zero-trust' }
        },
        {
            id: 'sc-2',
            topic: 'Threat Modeling',
            prompt: 'What does **STRIDE** stand for in Threat Modeling?',
            answer: 'Spoofing (identity), Tampering (data), Repudiation (audit trail), Information Disclosure (leaks), Denial of Service (availability), Elevation of Privilege (authZ).',
            visual: { type: 'diagram', diagram: 'stride-model' }
        },
        {
            id: 'sc-3',
            topic: 'Threat Intel',
            prompt: 'Signature-Based Detection vs Behavioral / Anomaly Detection (Pyramid of Pain)',
            answer: 'IPs and file hashes are trivial for attackers to rotate (bottom of Pyramid). Detecting TTPs (Tools, Techniques & Procedures via behavioral chains) hits the top of the Pyramid.',
            visual: { type: 'diagram', diagram: 'mitre-attack' }
        },
        {
            id: 'sc-4',
            topic: 'MITRE',
            prompt: 'Key **MITRE ATT&CK** Enterprise Tactics from foothold to impact',
            answer: 'Initial Access ➔ Execution ➔ Persistence ➔ Privilege Escalation ➔ Credential Access ➔ Discovery ➔ Lateral Movement ➔ Collection & Exfiltration / Impact.',
            visual: { type: 'diagram', diagram: 'mitre-attack' }
        },
        {
            id: 'sc-5',
            topic: 'Incident Response',
            prompt: 'The 6 Phases of **PICERL** Incident Response (NIST / SANS)',
            answer: '1. Preparation ➔ 2. Identification ➔ 3. Containment (short/long-term) ➔ 4. Eradication (root cause) ➔ 5. Recovery (verified clean) ➔ 6. Lessons Learned.',
            visual: { type: 'diagram', diagram: 'ir-picerl' }
        },
        {
            id: 'sc-6',
            topic: 'Incident Response',
            prompt: "Why shouldn't you immediately `reboot` or wipe a compromised server during Investigation?",
            answer: 'Rebooting destroys volatile RAM artifacts (injected processes, network sockets, encryption keys in memory). Isolate from network (`EDR quarantine` / security group) and capture memory/logs FIRST.',
            visual: { type: 'diagram', diagram: 'ir-picerl' }
        },
        {
            id: 'sc-7',
            topic: 'Tooling',
            prompt: 'SIEM vs EDR vs SOAR vs NDR: what does each watch?',
            answer: 'EDR = endpoint telemetry & containment (processes/DLLs/registry). NDR = East-West network traffic. SIEM = central log correlation & alerting. SOAR = automated playbook response.',
            visual: { type: 'diagram', diagram: 'siem-edr' }
        },
        {
            id: 'sc-8',
            topic: 'Windows Logs',
            prompt: 'High-value **Windows Security Event IDs** every SOC analyst knows',
            answer: '`4624/4625` Success/Failed Logon · `4688` Process Creation (enable command-line logging!) · `4672` Admin Privs · `4720` User Created · `7045` New Service · `1102` Audit Log Cleared.',
            visual: { type: 'diagram', diagram: 'win-event-ids' }
        },
        {
            id: 'sc-9',
            topic: 'Windows Sec',
            prompt: 'What is **Pass-the-Hash** / **Kerberoasting** in Windows AD & how do you detect/stop it?',
            answer: 'Pass-the-Hash reuses NTLM hashes without cracking plaintext (mitigate: disable NTLM, Credential Guard, Tiered Admin). Kerberoasting cracks service account TGS tickets offline (mitigate: gMSA / 25+ char passwords + AES).',
            visual: { type: 'diagram', diagram: 'kerberos-flow' }
        },
        {
            id: 'sc-10',
            topic: 'Active Defense',
            prompt: 'What is **Living off the Land (LotL)** and why is it hard to block?',
            answer: 'Attackers abuse legitimate signed OS binaries (`powershell.exe`, `certutil`, `curl`, `bash`, `ssh`) instead of dropping malware `.exe`s. Catch via parent-child process anomalies (e.g. `winword.exe -> powershell.exe`).',
            visual: { type: 'diagram', diagram: 'siem-edr' }
        },
        {
            id: 'sc-11',
            topic: 'Containers',
            prompt: 'Common **Container Escape** & misconfiguration risks in Docker/Kubernetes',
            answer: 'Running `--privileged`, running as UID `0` (root), or mounting `/var/run/docker.sock` inside a container—which effectively grants full root on the host OS.',
            visual: { type: 'diagram', diagram: 'container-escape' }
        },
        {
            id: 'sc-12',
            topic: 'Supply Chain',
            prompt: 'Software Supply Chain Attacks: **Dependency Confusion**, Typosquatting & **SBOM**',
            answer: 'Dependency Confusion registers a private internal package name on public npm/PyPI with a higher version. Defend with scoped packages, lockfiles (`npm ci`), hash pinning, and generating an **SBOM** (CycloneDX/SPDX).',
            visual: { type: 'diagram', diagram: 'supply-chain-sbom' }
        },
        {
            id: 'sc-13',
            topic: 'AppSec Ops',
            prompt: 'SAST vs DAST vs SCA vs IAST in a CI/CD pipeline',
            answer: 'SAST = static source code scan (Semgrep/CodeQL). SCA = third-party dependency CVEs (Dependabot/Trivy). DAST = black-box probing of a running app (ZAP).',
            visual: { type: 'diagram', diagram: 'supply-chain-sbom' }
        },
        {
            id: 'sc-14',
            topic: 'Vuln Mgmt',
            prompt: 'CVSS Score vs **EPSS** vs **CISA KEV**: how do you prioritize patching 1,000 CVEs?',
            answer: 'CVSS measures theoretical severity, NOT exploit likelihood. Prioritize by **KEV** (actively exploited in the wild) + **EPSS** probability + internet exposure/asset criticality.',
            visual: { type: 'diagram', diagram: 'stride-model' }
        },
        {
            id: 'sc-15',
            topic: 'Email Sec',
            prompt: 'How do **SPF**, **DKIM**, and **DMARC** work together to stop email spoofing?',
            answer: "SPF = DNS allowlist of sending server IPs. DKIM = cryptographic signature proving headers/body weren't altered. DMARC = tells receivers (`reject`/`quarantine`) what to do when SPF/DKIM fail alignment.",
            visual: { type: 'diagram', diagram: 'dns-records-sec' }
        },
        {
            id: 'sc-16',
            topic: 'Hardening',
            prompt: 'Principle of Least Privilege & Just-in-Time (JIT) Access',
            answer: 'Users, services, and CI runners get ONLY the minimum permissions needed right now. Standing permanent root/admin rights are replaced by time-boxed elevation with MFA + audit trail.',
            visual: { type: 'diagram', diagram: 'zero-trust' }
        },
        {
            id: 'sc-17',
            topic: 'Forensics',
            prompt: 'What is **Lateral Movement** vs **Command & Control (C2)** Beaconing in network logs?',
            answer: 'C2 Beaconing shows periodic outbound callbacks (fixed intervals/jitter) to rare external domains. Lateral Movement shows internal East-West spikes on SMB (445), WinRM (5985), RDP (3389), or SSH (22).',
            visual: { type: 'diagram', diagram: 'mitre-attack' }
        },
        {
            id: 'sc-18',
            topic: 'Resilience',
            prompt: 'What is the **3-2-1-1-0 Backup Rule** against Ransomware?',
            answer: '3 copies of data, on 2 different media, 1 offsite, 1 **offline / immutable (air-gapped)** so ransomware with domain admin cannot encrypt backups, and 0 unverified restore tests.',
            visual: { type: 'diagram', diagram: 'ir-picerl' }
        }
    ]
};
