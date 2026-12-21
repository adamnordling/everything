import { art, cols, flow, seq, term, type Scene } from './kit';

export const APPSEC_SCENES: Record<string, Scene> = {
    'as-1': seq(
        'Attacker|Victim browser|bank.com',
        '0>2 XSS: posts a comment with <script>',
        '2>1 page includes the script',
        '1: runs ‹as bank.com›, reads the page',
        '2: fix: encode output, CSP',
        '0>1 CSRF: evil.com auto-submits a form',
        '1>2 POST /transfer + ‹your cookie›',
        '2: fix: SameSite cookie + CSRF token'
    ),
    'as-2': term(
        "# Content-Security-Policy: object-src 'none'; base-uri 'self'",
        '<‹base› href="https://evil.example/">',
        '<script src="app.js">   # would load from evil',
        "‹✖ blocked›: base-uri 'self'",
        '<‹object› data="payload.swf">',
        "‹✖ blocked›: object-src 'none'"
    ),
    'as-3': seq(
        'Attacker|Your API|Cloud metadata',
        '0>1 fetch this: https://picture.example/a.png',
        '1>0 image preview ✔',
        '0>1 fetch this: http://‹169.254.169.254›/…',
        '1>2 your server asks, from inside',
        '2>1 ‹temporary IAM credentials›',
        '1>0 leaked',
        '1: fix: allowlist, block private IPs, IMDSv2'
    ),
    'as-4': term(
        '# logged in as user 101',
        '$ curl /api/invoices/‹101›',
        '200  {"owner": 101, "total": 420}',
        '$ curl /api/invoices/‹102›',
        '200  {"owner": ‹102›, "total": 9900}   # not yours!',
        '# fix: WHERE id = ? AND owner_id = current_user',
        '$ curl /api/invoices/102',
        '‹404›'
    ),
    'as-5': term(
        "# input: ' OR 1=1 --",
        '# concatenated:',
        "SELECT * FROM users WHERE name = ''‹ OR 1=1 --›'",
        '# → every row: the input became ‹SQL›',
        '# parameterized:',
        'PREPARE q: SELECT * FROM users WHERE name = ‹$1›',
        "EXECUTE q(\"' OR 1=1 --\")",
        '# → 0 rows: the input stayed ‹a value›'
    ),
    'as-6': seq(
        'Request A|Database|Request B',
        '0>1 balance? (check)',
        '2>1 balance? (check)',
        '1>0 100, enough',
        '1>2 100, enough',
        '0>1 subtract 100',
        '2>1 subtract 100 → ‹-100›',
        '1: fix: UPDATE … SET b=b-100 WHERE b>=100'
    ),
    'as-7': term(
        '$ GET /files?name=‹../../etc/passwd›',
        'root:x:0:0:…              # escaped the folder',
        '# fix: realpath(name).startsWith("/srv/uploads/")',
        '‹403›',
        '# deserialization:',
        'pickle.loads(upload)      # attacker picks the class',
        '‹code runs› while loading',
        '# fix: parse plain JSON, validate a schema'
    ),
    'as-8': cols(
        'Set this|Attack|Result',
        'nosniff | upload.txt full of JS | ‹stays text›',
        'HttpOnly | document.cookie | ‹session not listed›',
        'Secure | café Wi-Fi sniffing http | ‹cookie not sent›',
        'SameSite=Lax | evil.com form POST | ‹cookie not sent›'
    ),
    'as-9': seq(
        'App|Browser|Auth server',
        '0: verifier = random; challenge = SHA256(it)',
        '0>2 authorize + ‹challenge›',
        '1>2 user logs in',
        '2>0 short lived ‹code› (via redirect)',
        '0>2 code + ‹verifier›',
        '2: SHA256(verifier) == challenge ✔',
        '2>0 tokens, never in the URL'
    ),
    'as-10': cols(
        'Token|For whom|Job',
        '‹ID› (JWT) | the client app | who logged in',
        '‹Access› | the API | what may be done',
        '‹Refresh› | the auth server | get a new access token'
    ),
    'as-11': term(
        '# header.payload.signature',
        '{"alg":"‹none›"}.{"role":"admin"}.',
        '# ✖ pin the algorithm on the server',
        '$ echo eyJwdyI6InMzY3JldCJ9 | base64 -d',
        '{"pw":"‹s3cret›"}      # readable by anyone',
        '# logout… token still valid until ‹exp›',
        '# localStorage + XSS = ‹token stolen›'
    ),
    'as-12': seq(
        'Browser|App|Session store',
        '0>1 login',
        '1>2 save session ab12',
        '1>0 cookie: ab12 (just a random id)',
        '0>1 request with ab12',
        '1>2 ab12 valid?',
        '1>2 admin clicks “log out”: ‹delete ab12›',
        '0>1 request with ab12',
        '1>0 ‹401› immediately'
    ),
    'as-13': term(
        '$ echo -n hi | base64',
        'aGk=                 # ‹encoding›: anyone reverses it',
        '$ echo -n hi | sha256sum',
        '8f43…                # ‹hash›: one way',
        '$ openssl enc -aes-256-ctr …',
        'x9$…                 # ‹encryption›: key reverses it',
        '$ openssl dgst -sha256 -hmac KEY msg',
        'b7e1…                # ‹HMAC›: only key holders make it'
    ),
    'as-14': art(
        'ECB: same block in, same block out\n\nplain   [AAAA][AAAA][BBBB]\ncipher  [‹9f3c›][‹9f3c›][71ab]   pattern leaks',
        'CBC without a tag: flip a bit, see the error\n\n[71a‹b›] → server says “bad padding”\n        → ‹padding oracle›',
        'AEAD (GCM, ChaCha20-Poly1305)\n\n[cipher text ......][‹auth tag›]',
        'AEAD, one bit changed\n\n[cipher ‹x›ext ......][tag]  → ‹rejected›'
    ),
    'as-15': cols(
        'Stored with|Guesses per second (one GPU)|Verdict',
        'SHA-256 | billions | ‹cracked›',
        'bcrypt | thousands | ok',
        'scrypt | few, needs RAM | good',
        'Argon2id | few, needs RAM | ‹preferred›'
    ),
    'as-16': seq(
        'Client|Server',
        '0>1 ClientHello + ‹key share›',
        '1>0 ServerHello + key share',
        '1: both compute the same session key',
        '1>0 [certificate, signature, Finished]',
        '0>1 Finished + GET /  ‹1 round trip›',
        '1: ephemeral keys thrown away',
        '1: stolen cert key later ‹cannot decrypt› this'
    ),
    'as-17': seq(
        'Service A|Service B',
        '0>1 hello',
        '1>0 my certificate (leaf)',
        '0: leaf ← intermediate ← ‹root I trust› ✔',
        '1>0 now show me yours',
        '0>1 my certificate  ‹the mutual part›',
        '1: chains to our internal CA ✔',
        '0>1 encrypted traffic'
    ),
    'as-18': art(
        'real  : 9 f 3 a 7 c\nguess : ‹0› . . . . .\n== stops at byte 1      t = 10 ns',
        'real  : 9 f 3 a 7 c\nguess : 9 ‹0› . . . .\n== stops at byte 2      t = ‹20 ns›',
        'real  : 9 f 3 a 7 c\nguess : 9 f ‹0› . . .\n== stops at byte 3      t = ‹30 ns›  signature leaks',
        'compare_digest reads ‹every byte›\nany guess               t = 60 ns  nothing learned'
    ),
    'as-19': seq(
        'Alice|Bob',
        '1: Bob publishes his public key',
        '0>1 encrypted with ‹Bob public›',
        '1: only ‹Bob private› opens it: secrecy',
        '0: signs hash with ‹Alice private›',
        '0>1 message + signature',
        '1: verifies with ‹Alice public›: who + unchanged'
    ),
    'as-20': seq(
        'Client|Server',
        '0>1 slow asymmetric: my ECDHE share',
        '1>0 my ECDHE share',
        '0: same ‹shared key› on both sides',
        '1>0 fast AES: megabytes of data',
        '0>1 fast AES: more data'
    ),
    'as-21': art(
        'Clickjacking\n\n┌ cute-cats.example ──────┐\n│   [ WIN A PRIZE ]       │\n│   ‹invisible bank iframe› │\n└─────────────────────────┘\nthe click lands on “Transfer”',
        "Blocked\n\nContent-Security-Policy: ‹frame-ancestors 'none'›\nthe iframe stays empty",
        'Open redirect\n\nbank.com/login?next=‹https://evil.example›\nlooks like bank.com, ends on evil',
        'Blocked\n\nnext must be a ‹relative path› or allowlisted'
    ),
    'as-22': flow(
        'Ask KMS for a data key | KMS returns it twice: plain + encrypted',
        'Encrypt the 10 GB file ‹locally› | with the plain DEK',
        'Forget the plain DEK | store file + ‹encrypted DEK›',
        'Later: send only the small DEK to KMS | KEK ‹never leaves› the HSM',
        'Decrypt the file locally |'
    ),
    'as-23': term(
        '> Math.random()',
        '0.7318…',
        '> Math.random()',
        '0.1042…',
        '# attacker solves the generator state',
        '# next “reset code” predicted: ‹0.5529›',
        '> crypto.getRandomValues(new Uint8Array(16))',
        '‹unpredictable›, seeded by the OS'
    ),
    'as-24': term(
        '$ git rm .env && git commit -m "remove secret"',
        '$ git log -p --all | grep API_KEY',
        '+API_KEY=‹sk_live_51Hx…›     # still there',
        '# 1. ‹rotate the key› first',
        '# 2. inject at runtime from Vault / KMS / OIDC',
        '$ gitleaks protect --staged',
        '‹✖ leak found›, commit stopped'
    )
};

export const SOC_SCENES: Record<string, Scene> = {
    'sc-1': art(
        'Castle and moat\n\n[internet] ‖firewall‖  VPN ▶ PC ─ DB ─ files\ninside = ‹trusted›',
        'One stolen laptop inside\n\n‖firewall‖  ‹attacker› ▶ DB ▶ files ▶ everything',
        'Zero Trust: check every hop\n\nuser+device ▶ ‹[policy]› ▶ app\napp ‹mTLS›▶ [policy] ▶ DB',
        'Attacker on one PC\n\n‹attacker› ▶ [policy] ✖ DB\n          ▶ [policy] ✖ files'
    ),
    'sc-2': cols(
        'Threat|Breaks|Example',
        '‹S›poofing | identity | fake login page',
        '‹T›ampering | integrity | edited price in request',
        '‹R›epudiation | audit | “I never did that”',
        '‹I›nfo disclosure | secrecy | open storage bucket',
        '‹D›enial of service | availability | request flood',
        '‹E›levation | authorisation | user becomes admin'
    ),
    'sc-3': art(
        'Pyramid of Pain\n\n        /‹TTPs›\\          hard to change\n       / tools  \\\n      / artifacts\\\n     /  domains   \\\n    /     IPs      \\\n   /    hashes      \\   trivial to change',
        'You block a file hash\n\nattacker adds one byte → ‹new hash›, back in',
        'You detect the behaviour\n\nwinword.exe → powershell → download\nnew file, same chain → ‹still caught›'
    ),
    'sc-4': flow(
        '‹Initial Access› | phishing mail opened',
        '‹Execution› | macro starts PowerShell',
        '‹Persistence› | scheduled task',
        '‹Privilege Escalation› | local admin',
        '‹Credential Access› | dump LSASS',
        '‹Discovery› | list shares and admins',
        '‹Lateral Movement› | to the file server',
        '‹Exfiltration / Impact› | data out, then encrypt'
    ),
    'sc-5': flow(
        '‹P›reparation | playbooks, logging, contacts',
        '‹I›dentification | is it really an incident?',
        '‹C›ontainment | isolate the host, block the account',
        '‹E›radication | remove the root cause',
        '‹R›ecovery | restore, verify, watch closely',
        '‹L›essons learned | fix the gap, loop to Preparation'
    ),
    'sc-6': cols(
        'In RAM right now|After a reboot',
        'injected process | ‹~gone›',
        'open C2 connection | ‹~gone›',
        'decryption keys | ‹~gone›',
        '→ ‹isolate› the network first | → dump memory, then act'
    ),
    'sc-7': art(
        'laptop/server ──▶ ‹EDR›: processes, files, registry\n                   can isolate the host',
        'network flows ──▶ ‹NDR›: who talks to whom',
        'EDR ┐\nNDR ┼──▶ ‹SIEM›: all logs, correlates, alerts\nAD  ┘',
        'SIEM alert ──▶ ‹SOAR›: playbook\n  1 disable user  2 isolate host  3 open ticket'
    ),
    'sc-8': term(
        '$ Get-WinEvent -LogName Security',
        '‹4625›  failed logon  admin   x 300',
        '‹4624›  logon OK      admin   # they got in',
        '‹4672›  admin privileges assigned',
        '‹4688›  process created: powershell -enc …',
        '‹4720›  user created: helpdesk$',
        '‹7045›  new service installed (System log)',
        '‹1102›  audit log cleared   # covering tracks'
    ),
    'sc-9': seq(
        'Attacker|Domain controller|Server',
        '0: steals an NTLM ‹hash› from memory',
        '0>2 logs in with the hash itself (PtH)',
        '0>1 any user asks: ticket for svc-sql',
        '1>0 ticket encrypted with ‹svc-sql password›',
        '0: cracks it offline (Kerberoasting)',
        '1: detect: 4769 bursts with RC4; use gMSA'
    ),
    'sc-10': term(
        '# no malware file, only signed Windows tools',
        'winword.exe',
        ' └─ ‹powershell.exe› -nop -enc SQBFAFgA…',
        '     └─ ‹certutil.exe› -urlcache -f http://…',
        '# antivirus: every binary is “good”',
        '# EDR: Word starting PowerShell is ‹not normal›'
    ),
    'sc-11': term(
        '$ docker run -v /var/run/‹docker.sock›:/var/run/docker.sock x',
        '/ # docker run -v /:/host --privileged alpine',
        '/ # chroot /host',
        '‹root on the host›',
        '# fix: no socket mount, no --privileged,',
        '# USER 1000, drop capabilities'
    ),
    'sc-12': seq(
        'Your build|Private registry|Public npm',
        '0>1 need acme-utils (internal 1.4.0)',
        '2: attacker publishes acme-utils ‹99.0.0›',
        '0>2 resolver picks the ‹highest› version',
        '2>0 malicious install script runs',
        '0: fix: @acme/ scope + lockfile + npm ci',
        '0: SBOM answers “where do we use it?”'
    ),
    'sc-13': flow(
        '‹SAST› on commit | reads your source: SQL built by string',
        '‹SCA› on install | reads dependencies: lodash has a CVE',
        '‹DAST› on staging | attacks the running app from outside',
        '‹IAST› during tests | agent inside sees input reach the query'
    ),
    'sc-14': cols(
        'CVE|CVSS|Exploited? (KEV / EPSS)|Order',
        'A | 9.8 | no, 0.2%, internal only | ‹3rd›',
        'B | 7.5 | ‹in KEV›, internet facing | ‹1st›',
        'C | 8.1 | EPSS 70% | ‹2nd›'
    ),
    'sc-15': seq(
        'Sender|Receiving server|DNS',
        '0>1 mail “From: ceo@acme.com”',
        '1>2 SPF: which IPs may send for acme?',
        '1: sending IP not listed ‹✖›',
        '1>2 DKIM: public key for acme',
        '1: signature missing or broken ‹✖›',
        '1>2 DMARC: what now?',
        '2>1 ‹p=reject›'
    ),
    'sc-16': art(
        'Standing rights\n\nanna: ‹admin, all the time›\nphished at 03:00 → attacker is admin',
        'Just in time\n\nanna: reader\nrequest admin ▶ MFA ▶ approval',
        'anna: ‹admin, expires in 60 min›\nevery action logged',
        'anna: reader\nphished at 03:00 → attacker can only read'
    ),
    'sc-17': term(
        '# firewall log, one laptop',
        '12:00:00  → x7k2.example:443   312 B',
        '12:01:00  → x7k2.example:443   312 B',
        '12:02:00  → x7k2.example:443   312 B',
        '‹same interval, same size: C2 beacon›',
        '# east-west traffic',
        'laptop → srv1:445   laptop → srv2:3389',
        'laptop → srv3:5985  ‹lateral movement›'
    ),
    'sc-18': art(
        '‹3› copies\n\n[prod]   [backup A]   [backup B]',
        '‹2› media types\n\n[prod: SSD]  [NAS]  [object storage / tape]',
        '‹1› offsite  +  ‹1› offline or immutable\n\n[office] [NAS]  ‖  [locked cloud bucket]',
        'Ransomware with domain admin\n\n[‹~prod›] [‹~NAS›]  ‖  [‹immutable copy survives›]',
        '‹0› errors: restore actually tested ✔'
    )
};

export const SEC_PRACTICE_SCENES: Record<string, Scene> = {
    'sec-practice-1': flow(
        '‹Scope + written authorisation› | no paper, no test',
        'Reconnaissance | public info, domains',
        'Scanning | open ports and versions',
        'Exploitation | prove the weakness',
        'Post-exploitation | how far does it reach?',
        '‹Report with fixes› | the real deliverable'
    ),
    'sec-practice-2': term(
        '$ nmap ‹-sS› 10.0.0.5        # own lab host',
        '→ SYN   ← SYN-ACK   → RST   (never completes)',
        '22/tcp open  80/tcp open',
        '$ nmap ‹-sV› 10.0.0.5',
        '22/tcp open  ssh   OpenSSH 9.6',
        '$ nmap ‹-p-› 10.0.0.5',
        '‹31337/tcp› open    # outside the top 1000'
    ),
    'sec-practice-3': seq(
        'Browser|Burp|Server',
        '0>1 POST /buy qty=1 price=99',
        '1: paused: you edit ‹price=1›',
        '1>2 POST /buy qty=1 price=1',
        '2>1 200 OK: server ‹trusted the client›',
        '1: replay with another user id',
        '1>2 GET /orders/102'
    ),
    'sec-practice-4': seq(
        'Attacker|Firewall|Target',
        '2: bind shell: listens on :4444',
        '0>1 connect to :4444',
        '1: ‹inbound blocked› ✖',
        '0: reverse shell: attacker listens',
        '2>0 target connects ‹out› on :443',
        '1: outbound usually allowed',
        '1: defence: ‹egress filtering›'
    ),
    'sec-practice-5': flow(
        '‹1. CPU registers, cache, RAM› | gone at power off',
        '2. Network connections, processes | change by the second',
        '3. Disk | survives a reboot',
        '4. Remote logs, backups | stored elsewhere'
    ),
    'sec-practice-6': term(
        '$ sha256sum disk.img',
        '‹4be1…9a›  disk.img      # noted at collection',
        '14:02 collected by AN',
        '14:40 handed to forensics, signed',
        '$ sha256sum disk.img',
        '‹4be1…9a›  match: unchanged ✔',
        '# one flipped bit gives ‹c07d…›: evidence disputed'
    ),
    'sec-practice-7': term(
        '$ sudo ‹tcpdump› -ni eth0 port 53',
        'IP 10.0.0.5 > 1.1.1.1.53: A? example.com',
        '# packets on the wire (Wireshark: same, with a GUI)',
        '$ ‹dig› example.com MX',
        'example.com.  MX 0 .',
        ';; SERVER: 1.1.1.1#53',
        '# asks DNS a question and shows the answer'
    ),
    'sec-practice-8': seq(
        'Client|Access point|Eavesdropper',
        '0>1 WPA2 4-way handshake',
        '2: records the handshake',
        '2: tries passwords ‹offline›, millions a second',
        '0>1 WPA3 SAE exchange',
        '2: capture gives ‹nothing to test against›',
        '2: each guess needs the live AP',
        '2: password leaks later: old traffic ‹stays sealed›'
    ),
    'sec-practice-9': cols(
        'VPN|Runs on|Character',
        'IPsec | ‹IP layer› | mature, many options',
        'WireGuard | ‹UDP› | tiny code, fixed modern crypto',
        'TLS VPN | ‹TCP/UDP 443› | gets through most firewalls'
    ),
    'sec-practice-10': art(
        '00 h   breach ‹discovered›, clock starts',
        '00 h ──────▶ contain, assess the risk to people',
        '00 h ─────────────▶ ‹72 h› report to IMY',
        'high risk to people?\n‹also tell the people affected›, without delay'
    ),
    'sec-practice-11': art(
        'NIS2: essential + important entities\nmanagement is ‹accountable›',
        'significant incident\n0 h ──▶ ‹24 h› early warning',
        '0 h ──▶ 24 h ──▶ ‹72 h› incident notification',
        '24 h ──▶ 72 h ──▶ ‹1 month› final report'
    ),
    'sec-practice-12': flow(
        'Scope the ‹ISMS› | what are we protecting?',
        'Assess risk | likelihood × impact',
        'Pick controls | ‹Annex A: 93› (2022)',
        'Operate and keep evidence |',
        'Internal audit + ‹certification audit› |',
        'Improve, then assess again |'
    )
};
