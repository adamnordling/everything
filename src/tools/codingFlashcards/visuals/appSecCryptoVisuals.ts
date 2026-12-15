import { svgCompare, svgGrid4, svgPipeline, svgSequence, svgTriad, type Diagram } from './shared';

export const appSecCryptoDiagrams = {
    'xss-csrf': (): string =>
        svgCompare(
            'XSS (Code Inject)',
            'Runs evil JS in site',
            'Fix: Encode + CSP',
            'CSRF (Forged Req)',
            'Abuses auto-cookies',
            'Fix: SameSite + Token',
            'var(--accent-rose)',
            'var(--accent-amber)'
        ),
    'csp-block': (): string =>
        svgCompare(
            'CSP GUARD',
            "object-src 'none'",
            "base-uri 'self'",
            'CLICKJACK FIX',
            "frame-ancestors 'none'",
            'Nonces > unsafe-inline',
            'var(--accent-mint)',
            'var(--accent-brand)'
        ),
    'ssrf-metadata': (): string =>
        svgPipeline(
            [
                { title: 'User URL', sub: 'Unvalidated', color: 'var(--accent-rose)' },
                { title: 'Backend', sub: 'Fetches IMDS', color: 'var(--accent-amber)' },
                { title: '169.254.x', sub: 'Steals IAM keys', color: 'var(--accent-rose)' }
            ],
            'SSRF to cloud metadata service'
        ),
    'idor-bola': (): string =>
        svgCompare(
            'VULNERABLE',
            '/invoices/102',
            'Checks login only!',
            'FIXED AUTHZ',
            'invoice.owner_id',
            '=== current_user.id',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'sqli-param': (): string =>
        svgCompare(
            'STRING CONCAT',
            "WHERE id='" + "' OR 1=1",
            'Parsed as SQL code!',
            'PARAMETERIZED',
            'WHERE id = $1',
            'Data separate from AST',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'toctou-race': (): string =>
        svgCompare(
            'TOCTOU RACE',
            'Both check bal>=100',
            'Both withdraw! ($-100)',
            'ATOMIC / TX',
            'UPDATE ... WHERE',
            'bal >= 100 (1 wins)',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    nosniff: (): string =>
        svgCompare(
            'SNIFFING / TRAVERSAL',
            'avatar.jpg -> HTML/JS',
            '../../etc/passwd',
            'HARDENING',
            'nosniff header',
            'realpath + UUID name',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'samesite-cookie': (): string =>
        svgTriad(
            [
                { title: 'HttpOnly', sub: 'Hidden from JS', color: 'var(--accent-mint)' },
                { title: 'Secure', sub: 'HTTPS only', color: 'var(--accent-sky)' },
                { title: 'SameSite=Lax', sub: 'Blocks CSRF', color: 'var(--accent-brand)' }
            ],
            'Secure cookie flags'
        ),
    'oauth2-pkce': (): string =>
        svgSequence(
            'Client',
            'Auth Srv',
            [
                { dir: 'right', text: 'Login + SHA256(verifier)', color: 'var(--accent-brand)' },
                { dir: 'left', text: 'Short-lived Auth Code', color: 'var(--accent-amber)' },
                { dir: 'right', text: 'Code + Verifier -> Tokens', color: 'var(--accent-mint)' }
            ],
            'OAuth 2.0 Authorization Code with PKCE'
        ),
    'jwt-pitfalls': (): string =>
        svgGrid4(
            [
                { title: '1. alg: none / HS256', sub: 'Pin expected verify alg!', color: 'var(--accent-rose)' },
                { title: '2. Base64 != Encrypt', sub: 'Payload is readable!', color: 'var(--accent-amber)' },
                { title: '3. Hard to Revoke', sub: 'Short TTL / Session ID', color: 'var(--accent-brand)' },
                { title: '4. localStorage XSS', sub: 'Prefer HttpOnly cookie', color: 'var(--accent-mint)' }
            ],
            'Top 4 JWT security pitfalls'
        ),
    'crypto-triad': (): string =>
        svgTriad(
            [
                { title: 'Encode', sub: 'Base64 (0 secrecy)', color: 'var(--text-secondary)' },
                { title: 'Hash / HMAC', sub: '1-way integrity', color: 'var(--accent-brand)' },
                { title: 'Encrypt', sub: '2-way with key', color: 'var(--accent-mint)' }
            ],
            'Encoding vs Hashing vs Encryption'
        ),
    'sym-asym-aead': (): string =>
        svgCompare(
            'AEAD (AES-GCM)',
            'Confidential + Auth Tag',
            'NEVER reuse nonce!',
            'ASYMMETRIC (ECC)',
            'Enc: Pub | Dec: Priv',
            'Sign: Priv | Ver: Pub',
            'var(--accent-mint)',
            'var(--accent-brand)'
        ),
    'password-kdf': (): string =>
        svgCompare(
            'SHA-256 (FAST)',
            'Billions/sec on GPU',
            'Cracked easily!',
            'ARGON2ID / BCRYPT',
            'Salted + Memory-hard',
            'Slows brute-force',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'tls13-handshake': (): string =>
        svgSequence(
            'Client',
            'Server',
            [
                { dir: 'right', text: 'ClientHello + ECDHE Share', color: 'var(--accent-brand)' },
                { dir: 'left', text: 'ServerHello + Cert + Fin', color: 'var(--accent-sky)' },
                { dir: 'right', text: 'Encrypted App Data (1-RTT)', color: 'var(--accent-mint)' }
            ],
            'TLS 1.3 1-RTT handshake with PFS'
        ),
    'mtls-pki': (): string =>
        svgPipeline(
            [
                { title: 'Root CA', sub: 'OS Trust Store', color: 'var(--accent-sky)' },
                { title: 'Interm CA', sub: 'Signs leaf', color: 'var(--accent-brand)' },
                { title: 'mTLS Certs', sub: 'Client <-> Svc', color: 'var(--accent-mint)' }
            ],
            'PKI trust chain and mutual TLS'
        ),
    'timing-attack': (): string =>
        svgCompare(
            'NAIVE ==',
            'Fails on 1st bad byte',
            'Leaks length via timing',
            'timingSafeEqual',
            'Checks ALL bytes',
            'Constant-time exit',
            'var(--accent-rose)',
            'var(--accent-mint)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
