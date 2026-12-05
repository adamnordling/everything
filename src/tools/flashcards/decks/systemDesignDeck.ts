import type { FlashcardDeck } from '../types';

export const SYSTEM_DESIGN_DECK: FlashcardDeck = {
    id: 'sys-design',
    category: 'languages',
    categoryLabel: 'Languages, Systems & AI',
    title: 'System Design & Distributed Systems',
    subtitle: 'CAP/PACELC, consistent hashing, caching, rate limiters, queues & resilience',
    cards: [
        {
            id: 'sd-1',
            topic: 'Theory',
            prompt: 'CAP Theorem vs PACELC Theorem (why PACELC is better for real systems)',
            answer: 'CAP: during a network Partition, pick Consistency (CP) or Availability (AP). PACELC adds: ELSE (when healthy), trade off Latency vs Consistency (e.g. async replication = low latency, eventual consistency).',
            visual: { type: 'diagram', diagram: 'cap-pacelc' }
        },
        {
            id: 'sd-2',
            topic: 'Traffic',
            prompt: 'L4 (Transport) vs L7 (Application) Load Balancer',
            answer: 'L4 routes on IP+Port/TCP packets (ultra-fast, no TLS termination). L7 terminates TLS and inspects HTTP headers/URLs/cookies for smart path routing, auth & rate limiting.',
            visual: { type: 'diagram', diagram: 'lb-l4-l7' }
        },
        {
            id: 'sd-3',
            topic: 'Sharding',
            prompt: 'Why does `hash(key) % N` break when scaling caches, and how does **Consistent Hashing** fix it?',
            answer: 'Modulo remaps ~90%+ of keys when `N` changes. Consistent Hashing places nodes + virtual nodes on a `0..2^32` ring so adding/removing a server only moves `~1/N` keys.',
            visual: { type: 'diagram', diagram: 'consistent-hash' }
        },
        {
            id: 'sd-4',
            topic: 'Caching',
            prompt: 'Cache-Aside vs Write-Through vs Write-Back (Write-Behind)',
            answer: 'Cache-Aside: app checks cache, falls back to DB & fills cache. Write-Through: writes cache + DB synchronously (safe, slower writes). Write-Back: writes cache & flushes DB async (fastest, risk of data loss).',
            visual: { type: 'diagram', diagram: 'cache-patterns' }
        },
        {
            id: 'sd-5',
            topic: 'Caching',
            prompt: 'What is a **Cache Stampede (Thundering Herd)** and 3 ways to stop it?',
            answer: 'A hot key expires and 10,000 requests miss simultaneously, slamming the DB. Fix: 1. Singleflight / mutex coalescing, 2. Probabilistic early refresh, 3. Stale-while-revalidate.',
            visual: { type: 'diagram', diagram: 'cache-stampede' }
        },
        {
            id: 'sd-6',
            topic: 'Caching',
            prompt: 'Cache Penetration (missing keys) vs Cache Avalanche (mass expiry)',
            answer: 'Penetration: attackers query nonexistent IDs bypassing cache—fix with Bloom Filters or caching `null` briefly. Avalanche: all keys get identical TTL and expire together—fix with random TTL jitter.',
            visual: { type: 'diagram', diagram: 'cache-stampede' }
        },
        {
            id: 'sd-7',
            topic: 'Resilience',
            prompt: 'Rate Limiting: Token Bucket vs Leaky Bucket vs Sliding Window Log',
            answer: 'Token Bucket allows controlled short bursts up to bucket size (used by AWS/Stripe). Leaky Bucket smooths output at a fixed rate. Sliding Window Log/Counter avoids boundary burst spikes.',
            visual: { type: 'diagram', diagram: 'rate-limit-bucket' }
        },
        {
            id: 'sd-8',
            topic: 'Messaging',
            prompt: 'Message Queue (point-to-point) vs Pub/Sub (Kafka Event Stream)',
            answer: 'Queue delivers each job to ONE worker and deletes it on ACK. Pub/Sub broadcasts events to multiple independent consumer groups; Kafka retains an immutable replayable log.',
            visual: { type: 'diagram', diagram: 'queue-vs-pubsub' }
        },
        {
            id: 'sd-9',
            topic: 'Messaging',
            prompt: 'Why is "Exactly-Once Delivery" a myth, and how do **Idempotency Keys** achieve it?',
            answer: 'Networks drop ACKs, forcing retries ("at-least-once"). Clients attach a unique `Idempotency-Key` (UUID); the server stores/checks it atomically in DB/Redis so duplicate retries return the saved result.',
            visual: { type: 'diagram', diagram: 'idempotency-key' }
        },
        {
            id: 'sd-10',
            topic: 'Resilience',
            prompt: 'Circuit Breaker Pattern + Exponential Backoff with Jitter',
            answer: "Circuit Breaker trips OPEN when downstream error rate spikes, failing fast instead of exhausting threads (tests HALF-OPEN later). Jitter randomizes retry delays so clients don't retry in synchronized waves.",
            visual: { type: 'diagram', diagram: 'circuit-breaker' }
        },
        {
            id: 'sd-11',
            topic: 'Data Scaling',
            prompt: 'Database Replication (Read Replicas) vs Sharding (Horizontal Partitioning)',
            answer: 'Replication copies the full DB to read-only followers (scales reads, watch replication lag!). Sharding splits rows across multiple DBs by shard key (scales writes, makes cross-shard JOINs hard).',
            visual: { type: 'diagram', diagram: 'sharding-repl' }
        },
        {
            id: 'sd-12',
            topic: 'Data Scaling',
            prompt: 'Read-Your-Own-Writes problem with Read Replicas: how do you solve it?',
            answer: "After a user edits their profile, route that user's reads to the Primary for a short window (or pass a monotonic replication LSN token) so they don't see stale replica data.",
            visual: { type: 'diagram', diagram: 'sharding-repl' }
        },
        {
            id: 'sd-13',
            topic: 'Edge',
            prompt: 'Push vs Pull CDN & Cache-Control: `public, max-age=31536000, immutable` vs `must-revalidate`',
            answer: 'Versioned `/assets/app.a1b2.js` get `immutable` 1-year edge caching. `index.html` and API responses use `max-age=0, must-revalidate` so updates propagate instantly.',
            visual: { type: 'diagram', diagram: 'cdn-edge' }
        },
        {
            id: 'sd-14',
            topic: 'Observability',
            prompt: 'The 3 Pillars of Observability: Logs vs Metrics vs Distributed Traces',
            answer: 'Logs = discrete timestamped events (structured JSON). Metrics = cheap numeric aggregates over time (RED: Rate, Errors, Duration). Traces = end-to-end request span waterfall across services (`trace_id`).',
            visual: { type: 'diagram', diagram: 'observability-pillars' }
        },
        {
            id: 'sd-15',
            topic: 'Architecture',
            prompt: 'Modular Monolith vs Microservices: when are Microservices the wrong choice?',
            answer: 'Microservices add network latency, distributed transactions, and deployment overhead. Start with a well-bounded Modular Monolith unless independent scaling, fault isolation, or team autonomy demands splits.',
            visual: { type: 'diagram', diagram: 'lb-l4-l7' }
        },
        {
            id: 'sd-16',
            topic: 'Data Scaling',
            prompt: 'How do Distributed Transactions work without 2-Phase Commit locking: the **Saga Pattern**?',
            answer: 'Break a multi-service flow into local transactions publishing events. If Step 3 fails, run Compensating Transactions (e.g., refund payment, release inventory) backward instead of holding distributed DB locks.',
            visual: { type: 'diagram', diagram: 'queue-vs-pubsub' }
        },
        {
            id: 'sd-17',
            topic: 'Data Scaling',
            prompt: 'What is the **Transactional Outbox Pattern**?',
            answer: 'Never write to DB and publish to Kafka in two separate calls (one can crash!). Write business row + outbox event in the SAME atomic DB transaction, then let a relay/CDC push the outbox to Kafka.',
            visual: { type: 'diagram', diagram: 'idempotency-key' }
        },
        {
            id: 'sd-18',
            topic: 'Resilience',
            prompt: 'What is **Backpressure** in streaming systems and how do you handle it?',
            answer: 'When producers outpace consumers, unbounded queues cause OOM crashes. Enforce bounded buffers: signal slow-down, shed non-critical load, or sample/drop stale events.',
            visual: { type: 'diagram', diagram: 'rate-limit-bucket' }
        },
        {
            id: 'sd-19',
            topic: 'Architecture',
            prompt: 'Sync vs Async Processing: when should an API return `202 Accepted`?',
            answer: 'For heavy tasks (>500ms) like video encoding, PDF reports, or batch imports: validate fast, enqueue job, return `202` + job ID, and let client poll or receive WebSocket/webhook.',
            visual: { type: 'diagram', diagram: 'queue-vs-pubsub' }
        },
        {
            id: 'sd-20',
            topic: 'Resilience',
            prompt: 'How do **Graceful Shutdown** and **Health Checks** (`/healthz` vs `/readyz`) prevent dropped traffic?',
            answer: '`/readyz` fails first on `SIGTERM` so the Load Balancer drains new traffic; in-flight requests finish before exit. `/healthz` (liveness) only restarts truly wedged processes.',
            visual: { type: 'diagram', diagram: 'circuit-breaker' }
        },
        {
            id: 'sd-21',
            topic: 'Data Scaling',
            prompt: 'UUIDv4 vs UUIDv7 / ULID as Primary Keys in SQL Databases',
            answer: 'Random UUIDv4 causes random B-Tree page splits and cache churn at scale. Time-ordered UUIDv7 / ULID keeps inserts sequential at the right edge of the B-Tree while remaining globally unique.',
            visual: { type: 'diagram', diagram: 'btree-vs-lsm' }
        },
        {
            id: 'sd-22',
            topic: 'Edge',
            prompt: 'What is a **Reverse Proxy** (Nginx / Caddy / Cloudflare) vs a **Forward Proxy**?',
            answer: 'Forward proxy sits in front of CLIENTS (hiding/filtering client egress). Reverse proxy sits in front of SERVERS (TLS termination, caching, WAF, routing, hiding backend topology).',
            visual: { type: 'diagram', diagram: 'lb-l4-l7' }
        }
    ]
};
