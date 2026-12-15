import { svgCompare, svgPipeline, svgTriad, wrapSvg, type Diagram } from './shared';

export const systemDesignDiagrams = {
    'cap-pacelc': (): string =>
        svgCompare(
            'P: PARTITION',
            'Pick CP (Consistent)',
            'or AP (Available)',
            'E: ELSE (Healthy)',
            'Trade Latency (L)',
            'vs Consistency (C)',
            'var(--accent-amber)',
            'var(--accent-brand)'
        ),
    'lb-l4-l7': (): string =>
        svgCompare(
            'L4 BALANCER',
            'IP + Port packets',
            'Ultra-fast, blind',
            'L7 BALANCER',
            'TLS + HTTP URLs',
            'Smart route & WAF',
            'var(--accent-sky)',
            'var(--accent-mint)'
        ),
    'consistent-hash': (): string =>
        wrapSvg(
            `
            <circle cx="90" cy="46" r="30" fill="none" stroke="var(--border-bold)" stroke-width="2"/>
            <circle cx="90" cy="16" r="5" fill="var(--accent-mint)"/>
            <circle cx="118" cy="56" r="5" fill="var(--accent-brand)"/>
            <circle cx="62" cy="56" r="5" fill="var(--accent-amber)"/>
            <circle class="cf-svg-pulse-box" cx="107" cy="24" r="4" fill="var(--accent-rose)"/>
            <text x="218" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">Hash Ring 0..2^32</text>
            <text x="218" y="51" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Key walks clockwise</text>
            <text x="218" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">Scale moves ~1/N keys</text>
        `,
            'Consistent hashing ring'
        ),
    'cache-patterns': (): string =>
        svgTriad(
            [
                { title: 'Cache-Aside', sub: 'App reads/fills', color: 'var(--accent-brand)' },
                { title: 'Write-Thru', sub: 'Sync Cache + DB', color: 'var(--accent-mint)' },
                { title: 'Write-Back', sub: 'Async DB flush', color: 'var(--accent-amber)' }
            ],
            'Caching strategies'
        ),
    'cache-stampede': (): string =>
        svgCompare(
            'STAMPEDE RISK',
            'Hot key expires',
            '10k reqs slam DB',
            'DEFENSES',
            'Singleflight lock',
            'TTL Jitter + Bloom',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'rate-limit-bucket': (): string =>
        wrapSvg(
            `
            <rect x="26" y="18" width="76" height="56" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
            <circle cx="48" cy="58" r="5" fill="var(--accent-mint)"/>
            <circle cx="64" cy="58" r="5" fill="var(--accent-mint)"/>
            <circle cx="80" cy="58" r="5" fill="var(--accent-mint)"/>
            <circle cx="56" cy="44" r="5" fill="var(--accent-mint)"/>
            <circle cx="72" cy="44" r="5" fill="var(--accent-mint)"/>
            <text x="210" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">Token Bucket</text>
            <text x="210" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--accent-mint)">Refill R/sec · Allows burst</text>
            <text x="210" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--accent-rose)">Empty? HTTP 429</text>
        `,
            'Token bucket rate limiter'
        ),
    'queue-vs-pubsub': (): string =>
        svgCompare(
            'QUEUE (1 Worker)',
            'Point-to-point job',
            'Deleted after ACK',
            'PUB/SUB (Kafka)',
            'Broadcast to groups',
            'Replayable log',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'idempotency-key': (): string =>
        svgPipeline(
            [
                { title: 'Client UUID', sub: 'Retry x3', color: 'var(--accent-amber)' },
                { title: 'Atomic Check', sub: 'DB / Redis', color: 'var(--accent-brand)' },
                { title: '1 Charge', sub: 'Cached reply', color: 'var(--accent-mint)' }
            ],
            'Idempotency key retry safety'
        ),
    'circuit-breaker': (): string =>
        svgTriad(
            [
                { title: 'CLOSED', sub: 'Normal traffic', color: 'var(--accent-mint)' },
                { title: 'OPEN', sub: 'Fail fast (no wait)', color: 'var(--accent-rose)' },
                { title: 'HALF-OPEN', sub: 'Probe recovery', color: 'var(--accent-amber)' }
            ],
            'Circuit breaker state machine'
        ),
    'sharding-repl': (): string =>
        svgCompare(
            'REPLICATION',
            'Full copy on followers',
            'Scales READS (lag!)',
            'SHARDING',
            'Split rows by key',
            'Scales WRITES (no JOIN)',
            'var(--accent-sky)',
            'var(--accent-brand)'
        ),
    'cdn-edge': (): string =>
        svgCompare(
            '/assets/app.hash.js',
            'max-age=31536000',
            'immutable edge hit',
            '/index.html & API',
            'max-age=0',
            'must-revalidate',
            'var(--accent-mint)',
            'var(--accent-amber)'
        ),
    'observability-pillars': (): string =>
        svgTriad(
            [
                { title: 'LOGS', sub: 'JSON events', color: 'var(--accent-sky)' },
                { title: 'METRICS', sub: 'RED aggregates', color: 'var(--accent-mint)' },
                { title: 'TRACES', sub: 'Span waterfall', color: 'var(--accent-brand)' }
            ],
            'Three pillars of observability'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
