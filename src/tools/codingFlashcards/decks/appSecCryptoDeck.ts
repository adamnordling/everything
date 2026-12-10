import type { FlashcardDeck } from '../types';

export const APPSEC_CRYPTO_DECK: FlashcardDeck = {
    id: 'sec-web',
    category: 'security',
    categoryLabel: 'Security & Networking',
    title: 'AppSec, Auth & Applied Crypto',
    subtitle: 'OWASP Top 10, OAuth2 PKCE, JWT traps, TLS 1.3, mTLS, AEAD & side-channels',
    cards: [
        {
            id: 'as-1',
            topic: 'Web Vulns',
            prompt: 'XSS (Reflected, Stored, DOM) vs CSRF: core difference & defenses',
            answer: 'XSS runs attacker JS inside your origin (defend: context-aware encoding, CSP, `HttpOnly` cookies). CSRF tricks a logged-in browser into sending forged requests (defend: `SameSite=Lax/Strict`, CSRF tokens).',
            visual: { type: 'diagram', diagram: 'xss-csrf' }
        },
        {
            id: 'as-2',
            topic: 'Web Vulns',
            prompt: "What does `Content-Security-Policy: object-src 'none'; base-uri 'self';` stop?",
            answer: 'Blocks legacy plugin execution (`<object>/<embed>`) and `<base>` tag injection hijacking relative `<script>` paths. Pair with strict nonces/hashes instead of `unsafe-inline`.',
            visual: { type: 'diagram', diagram: 'csp-block' }
        },
        {
            id: 'as-3',
            topic: 'Web Vulns',
            prompt: 'What is **SSRF (Server-Side Request Forgery)** and why is `169.254.169.254` the #1 target?',
            answer: 'Attacker makes your backend fetch an arbitrary URL—reaching internal services or cloud IMDS (`169.254.169.254`) to steal IAM credentials. Fix: allowlist domains, block private/link-local CIDRs after DNS resolution, use IMDSv2.',
            visual: { type: 'diagram', diagram: 'ssrf-metadata' }
        },
        {
            id: 'as-4',
            topic: 'Web Vulns',
            prompt: 'IDOR / BOLA (Broken Object Level Authorization): why is it #1 in OWASP API Top 10?',
            answer: 'User `101` changes `/api/invoices/101` to `/102` and the server checks authentication ("are you logged in?") but forgets object ownership (`invoice.owner_id == current_user.id`).',
            visual: { type: 'diagram', diagram: 'idor-bola' }
        },
        {
            id: 'as-5',
            topic: 'Web Vulns',
            prompt: 'Why do **Parameterized Queries** completely stop SQL Injection (while string escaping fails)?',
            answer: 'Prepared statements send the SQL query AST and user data over separate protocol channels—the DB parser NEVER treats user input bytes as SQL syntax.',
            visual: { type: 'diagram', diagram: 'sqli-param' }
        },
        {
            id: 'as-6',
            topic: 'Web Vulns',
            prompt: 'What is a **TOCTOU Race Condition** (Time-of-Check to Time-of-Use)?',
            answer: 'Two concurrent requests both check `balance >= 100` before either subtracts `100`, double-spending funds. Fix with atomic conditional updates (`UPDATE ... WHERE balance >= 100`) or DB transactions.',
            visual: { type: 'diagram', diagram: 'toctou-race' }
        },
        {
            id: 'as-7',
            topic: 'Web Vulns',
            prompt: 'Path Traversal (`../../etc/passwd`) & Insecure Deserialization',
            answer: 'Path traversal escapes upload dirs—canonicalize path with `realpath` and verify prefix + random UUID filenames. Never `pickle.loads` / untrusted Java/YAML deserialize user payloads (gives RCE).',
            visual: { type: 'diagram', diagram: 'nosniff' }
        },
        {
            id: 'as-8',
            topic: 'Headers',
            prompt: 'Why set `X-Content-Type-Options: nosniff` + `SameSite` + `HttpOnly` + `Secure` on cookies?',
            answer: '`nosniff` stops browsers running text/image uploads as JS/HTML. `HttpOnly` hides session cookies from JS/XSS; `Secure` enforces HTTPS; `SameSite=Lax` blocks cross-site CSRF.',
            visual: { type: 'diagram', diagram: 'samesite-cookie' }
        },
        {
            id: 'as-9',
            topic: 'Auth',
            prompt: 'Walk through **OAuth 2.0 Authorization Code Flow + PKCE** (and why Implicit flow is dead)',
            answer: 'Client creates random `code_verifier`, hashes to `code_challenge`. After login, Auth Server returns short-lived `code`; client exchanges `code` + `code_verifier` directly for tokens—stopping code interception without client secrets.',
            visual: { type: 'diagram', diagram: 'oauth2-pkce' }
        },
        {
            id: 'as-10',
            topic: 'Auth',
            prompt: 'OAuth 2.0 vs OIDC: **Access Token** vs **ID Token** vs **Refresh Token**',
            answer: 'ID Token (JWT) proves user identity to the CLIENT app. Access Token grants scoped API access to the RESOURCE server. Refresh Token stays confidential to mint fresh short-lived Access Tokens.',
            visual: { type: 'diagram', diagram: 'saml-vs-oidc' }
        },
        {
            id: 'as-11',
            topic: 'Auth',
            prompt: 'Top 4 **JWT Pitfalls** in real applications',
            answer: "1. Accepting `alg: none` or RS256-to-HS256 key confusion (pin allowed algorithm!). 2. Storing secrets in payload (JWT is base64-encoded, NOT encrypted!). 3. Can't easily revoke before expiry. 4. Storing in `localStorage` exposed to XSS.",
            visual: { type: 'diagram', diagram: 'jwt-pitfalls' }
        },
        {
            id: 'as-12',
            topic: 'Auth',
            prompt: 'Stateful Session Cookie (Redis/DB) vs Stateless JWT: when is a Session Cookie actually better?',
            answer: 'For standard web apps! Server-side sessions allow instant 1-click logout/revocation, zero token bloat in headers, and zero JWT algorithm/XSS exposure.',
            visual: { type: 'diagram', diagram: 'jwt-pitfalls' }
        },
        {
            id: 'as-13',
            topic: 'Crypto',
            prompt: 'Hashing vs Encryption vs Encoding vs MAC/HMAC',
            answer: 'Encoding = format translation, zero security (Base64). Hashing = 1-way digest (SHA-256). Encryption = confidentiality with key (AES). HMAC = keyed integrity + authenticity.',
            visual: { type: 'diagram', diagram: 'crypto-triad' }
        },
        {
            id: 'as-14',
            topic: 'Crypto',
            prompt: 'Why must modern symmetric encryption be **AEAD** (e.g. `AES-256-GCM` or `ChaCha20-Poly1305`) instead of ECB/CBC?',
            answer: 'ECB leaks patterns! Unauthenticated CBC is vulnerable to Padding Oracle attacks. AEAD gives BOTH confidentiality AND a tamper-proof authentication tag (never reuse a nonce with the same key!).',
            visual: { type: 'diagram', diagram: 'sym-asym-aead' }
        },
        {
            id: 'as-15',
            topic: 'Crypto',
            prompt: 'Password Hashing: why is `SHA-256` terrible for passwords, and what should you use?',
            answer: 'SHA-256 runs billions of guesses/sec on GPUs. Use memory-hard salted KDFs: **Argon2id** (preferred), `scrypt`, or `bcrypt` to make brute-forcing prohibitively expensive.',
            visual: { type: 'diagram', diagram: 'password-kdf' }
        },
        {
            id: 'as-16',
            topic: 'Crypto',
            prompt: 'Walk through the **TLS 1.3 Handshake** (1-RTT) & why **Perfect Forward Secrecy (PFS)** matters',
            answer: "ClientHello (supported ciphers + ECDHE key share) ➔ ServerHello (key share + encrypted cert + verify) ➔ data flows in 1 RTT! Ephemeral ECDHE means even if the server's long-term private key leaks later, past traffic stays safe.",
            visual: { type: 'diagram', diagram: 'tls13-handshake' }
        },
        {
            id: 'as-17',
            topic: 'Crypto',
            prompt: 'What is **mTLS (Mutual TLS)** and how does a **PKI Certificate Chain** verify trust?',
            answer: 'Standard TLS verifies only the server; mTLS requires BOTH client and server to present signed certs (Zero Trust service-to-service auth). Trust walks `Leaf Cert -> Intermediate CA -> OS/Browser Root CA`.',
            visual: { type: 'diagram', diagram: 'mtls-pki' }
        },
        {
            id: 'as-18',
            topic: 'Crypto',
            prompt: 'Why must HMAC/token comparisons use **Constant-Time Comparison** (`hmac.compare_digest` / `timingSafeEqual`)?',
            answer: 'Standard `==` returns `false` on the very first mismatched byte. Measuring nanosecond response differences lets attackers guess valid HMAC signatures 1 byte at a time (Timing Side-Channel).',
            visual: { type: 'diagram', diagram: 'timing-attack' }
        },
        {
            id: 'as-19',
            topic: 'Crypto',
            prompt: 'Digital Signature vs Encryption with Asymmetric Keys (RSA / Ed25519)',
            answer: "Encryption: encrypt with recipient's PUBLIC key, only their PRIVATE key decrypts. Signature: sign hash with YOUR PRIVATE key, anyone verifies with your PUBLIC key (integrity + non-repudiation).",
            visual: { type: 'diagram', diagram: 'sym-asym-aead' }
        },
        {
            id: 'as-20',
            topic: 'Crypto',
            prompt: 'Hybrid Encryption: why does TLS/PGP use Asymmetric crypto only for key exchange?',
            answer: 'Asymmetric math (RSA/ECC) is ~1,000x slower than AES/ChaCha20 and has small payload limits. Use ECDHE/RSA to establish a shared symmetric session key, then stream bulk data with AEAD.',
            visual: { type: 'diagram', diagram: 'tls13-handshake' }
        },
        {
            id: 'as-21',
            topic: 'Web Vulns',
            prompt: 'Clickjacking & Open Redirect: how do attackers abuse them and how do you block them?',
            answer: "Clickjacking embeds your site in an invisible `<iframe>`—block via `CSP frame-ancestors 'none'` & `X-Frame-Options`. Open Redirect bounces phishing links via `?next=evil.com`—allowlist relative paths.",
            visual: { type: 'diagram', diagram: 'csp-block' }
        },
        {
            id: 'as-22',
            topic: 'Cloud Sec',
            prompt: 'What is **Envelope Encryption** in Cloud KMS (AWS KMS / GCP / Azure Key Vault)?',
            answer: 'Never send 10 GB files to KMS. Generate a local Data Encryption Key (DEK) to encrypt data fast, then encrypt the DEK using the master Key Encryption Key (KEK) inside KMS and store both.',
            visual: { type: 'diagram', diagram: 'mtls-pki' }
        },
        {
            id: 'as-23',
            topic: 'Crypto',
            prompt: 'Cryptographic CSPRNG (`crypto.getRandomValues` / `secrets`) vs `Math.random()`',
            answer: '`Math.random()` uses a predictable PRNG (XorShift128+)—attackers observing a few outputs can predict future session tokens/reset codes. Always use OS-seeded CSPRNGs for security tokens.',
            visual: { type: 'diagram', diagram: 'crypto-triad' }
        },
        {
            id: 'as-24',
            topic: 'Cloud Sec',
            prompt: 'Secrets Management: why `.env` files in prod or hardcoded keys in Git history are dangerous',
            answer: 'Deleting a secret in a new commit leaves it forever in Git history. Use short-lived IAM/OIDC workload identity or KMS/Vault injection, and scan repos pre-commit (`gitleaks`/`secretlint`).',
            visual: { type: 'diagram', diagram: 'mtls-pki' }
        }
    ]
};
