import { svgCompare, svgGrid4, svgPipeline, svgTriad, type Diagram } from './shared';

export const interviewsDiagrams = {
    'iv-url-to-pixel': (): string =>
        svgPipeline(
            [
                { title: 'DNS', sub: 'Resolve IP', color: 'var(--accent-sky)' },
                { title: 'TCP+TLS', sub: '1-RTT / QUIC', color: 'var(--accent-brand)' },
                { title: 'HTTP/App', sub: 'DB + Cache', color: 'var(--accent-amber)' },
                { title: 'DOM->GPU', sub: 'Paint & Show', color: 'var(--accent-mint)' }
            ],
            'End-to-end URL to pixel flow'
        ),
    'iv-debug-502': (): string =>
        svgPipeline(
            [
                { title: 'Deploys?', sub: 'Check diff', color: 'var(--accent-amber)' },
                { title: '502/504', sub: 'Crash vs Hung', color: 'var(--accent-rose)' },
                { title: 'Pools/DB', sub: 'CPU/Conn sat', color: 'var(--accent-brand)' },
                { title: 'Mitigate', sub: 'Rollback 1st', color: 'var(--accent-mint)' }
            ],
            'Production 502/504 debugging'
        ),
    'iv-memory-leak': (): string =>
        svgPipeline(
            [
                { title: 'RSS Climb', sub: 'No GC sawtooth', color: 'var(--accent-rose)' },
                { title: '2 Snapshots', sub: 'Diff retained', color: 'var(--accent-amber)' },
                { title: 'Root Cause', sub: 'Cache / Listener', color: 'var(--accent-mint)' }
            ],
            'Memory leak triage'
        ),
    'iv-api-styles': (): string =>
        svgTriad(
            [
                { title: 'REST', sub: 'HTTP cache/CRUD', color: 'var(--accent-mint)' },
                { title: 'GraphQL', sub: 'Flexible UI query', color: 'var(--accent-amber)' },
                { title: 'gRPC', sub: 'Binary internal', color: 'var(--accent-brand)' }
            ],
            'API architecture styles'
        ),
    'iv-cursor-paging': (): string =>
        svgCompare(
            'OFFSET ?page=500',
            'Discards 10k rows',
            'Slow + duplicates',
            'CURSOR ?after=id',
            'Indexed WHERE < id',
            'O(log n) at any depth',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'iv-test-pyramid': (): string =>
        svgTriad(
            [
                { title: 'Unit (Many)', sub: 'Pure fast logic', color: 'var(--accent-mint)' },
                { title: 'Integ (Real)', sub: 'Testcontainers DB', color: 'var(--accent-brand)' },
                { title: 'E2E (Few)', sub: 'Critical flows', color: 'var(--accent-amber)' }
            ],
            'Software testing pyramid'
        ),
    'iv-slo-error-budget': (): string =>
        svgGrid4(
            [
                { title: 'SLI', sub: 'Measured 99.95%', color: 'var(--accent-sky)' },
                { title: 'SLO', sub: 'Target 99.9%', color: 'var(--accent-mint)' },
                { title: 'Error Budget', sub: '0.1% spendable risk', color: 'var(--accent-amber)' },
                { title: 'p95 / p99', sub: 'Catches tail spikes!', color: 'var(--accent-brand)' }
            ],
            'SLI, SLO, Error Budget and tail latency'
        ),
    'iv-star-tradeoff': (): string =>
        svgPipeline(
            [
                { title: 'Context', sub: 'Scale & Goal', color: 'var(--accent-sky)' },
                { title: 'My Action', sub: 'Trade-off X/Y', color: 'var(--accent-brand)' },
                { title: 'Result', sub: 'Metrics + Learn', color: 'var(--accent-mint)' }
            ],
            'Interview STAR and trade-off framework'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
