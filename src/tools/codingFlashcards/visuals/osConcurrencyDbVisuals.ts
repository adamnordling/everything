import { svgCompare, svgGrid4, svgPipeline, svgTriad, type Diagram } from './shared';

export const osConcurrencyDbDiagrams = {
    'process-thread': (): string =>
        svgTriad(
            [
                { title: 'Process', sub: 'Isolated RAM (~MB)', color: 'var(--accent-amber)' },
                { title: 'OS Thread', sub: 'Shared heap (~KB)', color: 'var(--accent-brand)' },
                { title: 'Coroutine', sub: 'Async state (~B)', color: 'var(--accent-mint)' }
            ],
            'Process vs Thread vs Coroutine'
        ),
    'race-vs-datarace': (): string =>
        svgCompare(
            'DATA RACE',
            '2 threads, 1 addr',
            '>=1 write, no sync',
            'RACE CONDITION',
            'Timing logic flaw',
            'Check-then-act bug',
            'var(--accent-rose)',
            'var(--accent-amber)'
        ),
    'mutex-sem-spin': (): string =>
        svgGrid4(
            [
                { title: 'Mutex', sub: '1 owner · Sleeps waiters', color: 'var(--accent-brand)' },
                { title: 'Semaphore', sub: 'N permits · Signaling', color: 'var(--accent-mint)' },
                { title: 'Spinlock', sub: 'CPU busy-loop (tiny)', color: 'var(--accent-amber)' },
                { title: 'RwLock', sub: 'Many readers XOR 1 writer', color: 'var(--accent-sky)' }
            ],
            'Synchronization primitives'
        ),
    deadlock: (): string =>
        svgGrid4(
            [
                { title: '1. Mutual Excl', sub: 'Exclusive resource', color: 'var(--accent-rose)' },
                { title: '2. Hold & Wait', sub: 'Keep A, wait for B', color: 'var(--accent-rose)' },
                { title: '3. No Preempt', sub: 'Cannot force release', color: 'var(--accent-amber)' },
                { title: '4. Circular Wait', sub: 'Fix: Global Lock Order', color: 'var(--accent-mint)' }
            ],
            'Deadlock 4 Coffman conditions'
        ),
    'lockfree-cas': (): string =>
        svgPipeline(
            [
                { title: 'Read Val', sub: 'Expected = A', color: 'var(--accent-brand)' },
                { title: 'Atomic CAS', sub: 'If *p==A -> B', color: 'var(--accent-mint)' },
                { title: 'ABA Risk', sub: 'A->B->A fooled', color: 'var(--accent-rose)' }
            ],
            'Compare-And-Swap lock-free atomic'
        ),
    'async-state-machine': (): string =>
        svgPipeline(
            [
                { title: 'Poll()', sub: 'Run to await', color: 'var(--accent-brand)' },
                { title: 'Pending', sub: 'Register epoll', color: 'var(--accent-amber)' },
                { title: 'Wake()', sub: 'Resume state', color: 'var(--accent-mint)' }
            ],
            'Async/await compiler state machine'
        ),
    'io-epoll-iocp': (): string =>
        svgCompare(
            'BLOCKING I/O',
            '1 thread per socket',
            'C10K context churn',
            'EPOLL / KQUEUE',
            '1 loop -> 100k FDs',
            'Wake only ready FDs',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'btree-vs-lsm': (): string =>
        svgCompare(
            'B+TREE (Postgres)',
            'In-place page update',
            'Fast reads · Random write',
            'LSM-TREE (RocksDB)',
            'MemTable + SSTables',
            'Blistering writes + Bloom',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'acid-mvcc': (): string =>
        svgCompare(
            'WAL (Durability)',
            'Append log BEFORE',
            'Replay after crash',
            'MVCC (Snapshots)',
            'Row versions by txID',
            'Readers != block writers',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'isolation-levels': (): string =>
        svgTriad(
            [
                { title: 'Read Commit', sub: 'Fresh snap/stmt', color: 'var(--accent-sky)' },
                { title: 'Repeat Read', sub: 'Tx snapshot', color: 'var(--accent-brand)' },
                { title: 'Serializable', sub: 'No anomalies', color: 'var(--accent-mint)' }
            ],
            'SQL isolation levels'
        ),
    'index-leftmost': (): string =>
        svgCompare(
            'INDEX (a, b, c)',
            'WHERE a=1 AND b=2',
            'Uses B-Tree + INCLUDE',
            'SKIPPED PREFIX',
            'WHERE b=2 (no a)',
            'Full Seq Scan!',
            'var(--accent-mint)',
            'var(--accent-rose)'
        ),
    'n-plus-one': (): string =>
        svgCompare(
            'N+1 QUERIES',
            '1 parent + 100 loops',
            '101 round-trips!',
            'BATCH / JOIN',
            'WHERE id IN (...)',
            '1–2 round-trips',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'conn-pool': (): string =>
        svgPipeline(
            [
                { title: 'App Reqs', sub: '1,000 workers', color: 'var(--accent-brand)' },
                { title: 'PgBouncer', sub: 'Reuse warm TLS', color: 'var(--accent-mint)' },
                { title: 'Postgres', sub: '20-50 DB procs', color: 'var(--accent-sky)' }
            ],
            'Database connection pooling'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
