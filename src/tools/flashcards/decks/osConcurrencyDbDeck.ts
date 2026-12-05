import type { FlashcardDeck } from '../types';

export const OS_CONCURRENCY_DB_DECK: FlashcardDeck = {
    id: 'cs-os-arch',
    category: 'cs',
    categoryLabel: 'CS Under-the-Hood',
    title: 'OS, Concurrency & Databases',
    subtitle: 'Threads vs async state machines, lock-free CAS, B+Trees, MVCC & SQL indexes',
    cards: [
        {
            id: 'od-1',
            topic: 'OS',
            prompt: 'Process vs OS Thread vs Green Thread / Coroutine',
            answer: 'Process: isolated virtual memory (~MBs). OS Thread: shared heap, own stack, kernel-scheduled (~KBs–MBs). Coroutine/Async Task: user-space state machine, ~bytes, multiplexed onto few OS threads.',
            visual: { type: 'diagram', diagram: 'process-thread' }
        },
        {
            id: 'od-2',
            topic: 'Concurrency',
            prompt: 'Concurrency vs Parallelism: what is the exact difference?',
            answer: 'Concurrency = structuring/interleaving multiple tasks making progress (works on 1 core). Parallelism = physically executing multiple tasks at the exact same instant across multiple CPU cores.',
            visual: { type: 'diagram', diagram: 'process-thread' }
        },
        {
            id: 'od-3',
            topic: 'Concurrency',
            prompt: 'Race Condition vs Data Race: can you have one without the other?',
            answer: 'Data Race = unsynchronized concurrent access to same memory where >=1 is a write (UB in C++/Rust). Race Condition = logic bug from timing/ordering (e.g. check-then-act even with individual mutex locks!).',
            visual: { type: 'diagram', diagram: 'race-vs-datarace' }
        },
        {
            id: 'od-4',
            topic: 'Concurrency',
            prompt: 'Mutex vs Semaphore vs Spinlock vs Read-Write Lock (`RwLock`)',
            answer: 'Mutex: binary ownership lock (sleeps thread). Semaphore: counter allowing N permits (signaling). Spinlock: busy-waits in loop (only for tiny kernel locks). RwLock: many readers OR 1 writer.',
            visual: { type: 'diagram', diagram: 'mutex-sem-spin' }
        },
        {
            id: 'od-5',
            topic: 'Concurrency',
            prompt: 'What 4 Coffman conditions must hold simultaneously for a Deadlock (and how to prevent it)?',
            answer: '1. Mutual Exclusion, 2. Hold & Wait, 3. No Preemption, 4. Circular Wait. Simplest prevention: enforce a global Lock Ordering (always lock A before B).',
            visual: { type: 'diagram', diagram: 'deadlock' }
        },
        {
            id: 'od-6',
            topic: 'Concurrency',
            prompt: 'How do Lock-Free Atomics work (CAS — Compare-And-Swap) & what is the ABA problem?',
            answer: 'CPU instruction atomically checks `if *ptr == expected { *ptr = new }` without a mutex. ABA problem: value changes `A -> B -> A` between check and swap, fooling pointer-based lock-free lists.',
            visual: { type: 'diagram', diagram: 'lockfree-cas' }
        },
        {
            id: 'od-7',
            topic: 'Async I/O',
            prompt: 'How does `async/await` work under the hood without blocking an OS thread?',
            answer: 'The compiler rewrites an `async` function into a State Machine struct. Each `await` suspends and registers an OS readiness event (`epoll`/`kqueue`/`IOCP`); the executor resumes it only when I/O is ready.',
            visual: { type: 'diagram', diagram: 'async-state-machine' }
        },
        {
            id: 'od-8',
            topic: 'Async I/O',
            prompt: 'Blocking vs Non-Blocking I/O Multiplexing (`epoll` / `kqueue` / `io_uring`)',
            answer: 'Blocking ties up 1 thread per socket (C10K problem). `epoll`/`kqueue` lets 1 event loop watch 100,000+ sockets and wake up ONLY for descriptors that have bytes ready.',
            visual: { type: 'diagram', diagram: 'io-epoll-iocp' }
        },
        {
            id: 'od-9',
            topic: 'Databases',
            prompt: 'B+Tree Index (Postgres/MySQL) vs LSM-Tree (RocksDB/Cassandra)',
            answer: 'B+Tree updates pages in place: fast predictable reads, slower random writes. LSM-Tree appends writes sequentially to MemTable + SSTables: blistering write throughput, slower reads (needs Bloom filters + compaction).',
            visual: { type: 'diagram', diagram: 'btree-vs-lsm' }
        },
        {
            id: 'od-10',
            topic: 'Databases',
            prompt: 'How does the **Write-Ahead Log (WAL)** guarantee Durability in ACID?',
            answer: 'Changes are appended sequentially to the WAL on disk BEFORE modifying main B-Tree pages in RAM. If power fails mid-transaction, the DB replays committed WAL records on restart.',
            visual: { type: 'diagram', diagram: 'acid-mvcc' }
        },
        {
            id: 'od-11',
            topic: 'Databases',
            prompt: 'How does **MVCC** (Multi-Version Concurrency Control) let readers never block writers?',
            answer: 'Instead of overwriting rows with locks, MVCC writes a new row version tagged with transaction IDs. Readers see a consistent snapshot at their start timestamp while writers append new versions.',
            visual: { type: 'diagram', diagram: 'acid-mvcc' }
        },
        {
            id: 'od-12',
            topic: 'Databases',
            prompt: 'SQL Isolation Levels: Read Committed vs Repeatable Read vs Serializable',
            answer: 'Read Committed: no dirty reads, allows non-repeatable reads. Repeatable Read: consistent snapshot (Postgres blocks phantoms too, MySQL locks gaps). Serializable: equivalent to strictly sequential execution.',
            visual: { type: 'diagram', diagram: 'isolation-levels' }
        },
        {
            id: 'od-13',
            topic: 'Databases',
            prompt: 'Composite Index `(a, b, c)`: why does `WHERE b = 5` skip the index (Leftmost Prefix Rule)?',
            answer: 'The B-Tree sorts first by `a`, then `b`, then `c`. Filtering on `(a)`, `(a, b)`, or `(a, b, c)` uses the index; skipping `a` forces a full scan.',
            visual: { type: 'diagram', diagram: 'index-leftmost' }
        },
        {
            id: 'od-14',
            topic: 'Databases',
            prompt: 'What is a **Covering Index** (`INCLUDE` columns) and why does it double query speed?',
            answer: 'When every column in your `SELECT` is already inside the index leaf, the DB executes an Index-Only Scan and completely skips fetching the main table heap row.',
            visual: { type: 'diagram', diagram: 'index-leftmost' }
        },
        {
            id: 'od-15',
            topic: 'Databases',
            prompt: 'What is the **N+1 Query Problem** in ORMs and how do you fix it?',
            answer: 'Fetching 100 parent rows (1 query) and then looping to fetch children per parent (100 queries). Fix with `JOIN`, `WHERE id IN (...)` batching, or DataLoader.',
            visual: { type: 'diagram', diagram: 'n-plus-one' }
        },
        {
            id: 'od-16',
            topic: 'Databases',
            prompt: 'Optimistic vs Pessimistic Locking (`SELECT ... FOR UPDATE` vs `version` column)',
            answer: 'Pessimistic acquires a DB row lock upfront (good under high write contention). Optimistic checks `WHERE id = ? AND version = ?` on update (zero lock wait under low contention).',
            visual: { type: 'diagram', diagram: 'acid-mvcc' }
        },
        {
            id: 'od-17',
            topic: 'Databases',
            prompt: 'Why do you need a **Connection Pool** (PgBouncer / HikariCP) in front of Postgres?',
            answer: 'Opening a TCP+TLS+auth DB connection costs ~10–30ms and spawns a Postgres backend process (~5–10MB RAM). Pools reuse warm connections and cap concurrent DB load.',
            visual: { type: 'diagram', diagram: 'conn-pool' }
        },
        {
            id: 'od-18',
            topic: 'Databases',
            prompt: 'Normalization (3NF) vs Denormalization: when do you break 3NF on purpose?',
            answer: '3NF eliminates duplicate data and update anomalies. Denormalize selectively (or use materialized views) for read-heavy hot paths where multi-table JOINs bottleneck latency.',
            visual: { type: 'diagram', diagram: 'btree-vs-lsm' }
        },
        {
            id: 'od-19',
            topic: 'OS',
            prompt: 'Copy-on-Write (`fork()`): why can a 16 GB Redis process `fork()` in milliseconds?',
            answer: 'OS `fork()` only copies the Page Table pointers marked read-only, sharing physical RAM pages. A physical page copy only happens if parent or child writes to that specific 4KB page.',
            visual: { type: 'diagram', diagram: 'virtual-memory-tlb' }
        },
        {
            id: 'od-20',
            topic: 'OS',
            prompt: 'Context Switch cost: what actually changes when the OS swaps Thread A for Thread B?',
            answer: 'Saves/restores CPU registers & stack pointer, flushes or tags TLB (if switching processes), and leaves L1/L2 caches cold—why 10,000 idle threads kill throughput.',
            visual: { type: 'diagram', diagram: 'process-thread' }
        },
        {
            id: 'od-21',
            topic: 'Concurrency',
            prompt: 'What is **Priority Inversion** (classic Mars Pathfinder bug) and how do OSes fix it?',
            answer: 'A low-priority thread holds a lock needed by a high-priority thread, while a medium-priority thread preempts the low one. Fix: Priority Inheritance (temporarily boost lock holder).',
            visual: { type: 'diagram', diagram: 'mutex-sem-spin' }
        },
        {
            id: 'od-22',
            topic: 'Databases',
            prompt: 'SQL vs NoSQL (Document / Key-Value / Columnar): how do you choose in an interview?',
            answer: 'Default to Relational SQL (ACID, joins, flexible queries). Choose KV/Redis for sub-ms cache, Document for polymorphic schemas, Wide-Column (Cassandra) for massive time-series writes.',
            visual: { type: 'diagram', diagram: 'btree-vs-lsm' }
        }
    ]
};
