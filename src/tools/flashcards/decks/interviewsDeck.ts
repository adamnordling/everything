import type { FlashcardDeck } from '../types';

export const INTERVIEWS_DECK: FlashcardDeck = {
    id: 'workplace-interviews',
    category: 'devops',
    categoryLabel: 'DevOps, Git & Interviews',
    title: 'Workplace & Technical Interviews',
    subtitle: 'End-to-end architecture questions, prod debugging, APIs, testing, SLOs & STAR',
    cards: [
        {
            id: 'iv-1',
            topic: 'Classic E2E',
            prompt: '"What happens when you type `https://app.com` in a browser and press Enter?"',
            answer: '1. DNS lookup ➔ 2. TCP 3-way + TLS 1.3 handshake (or QUIC) ➔ 3. HTTP GET hits CDN/Reverse Proxy/App ➔ 4. Server queries DB/Cache ➔ 5. Browser parses HTML/CSS/JS, builds DOM+CSSOM, Layout/Paint/Composite.',
            visual: { type: 'diagram', diagram: 'iv-url-to-pixel' }
        },
        {
            id: 'iv-2',
            topic: 'Debugging',
            prompt: '"Users report sudden `502 Bad Gateway` / `504 Gateway Timeout` spikes in production. How do you triage?"',
            answer: 'Check recent deploys/config changes FIRST ➔ inspect LB/Nginx error logs (`502`=upstream crashed/OOMKilled, `504`=upstream hung) ➔ check CPU/RAM/DB connection pool saturation & downstream health ➔ rollback/mitigate before deep RCA.',
            visual: { type: 'diagram', diagram: 'iv-debug-502' }
        },
        {
            id: 'iv-3',
            topic: 'Debugging',
            prompt: '"A backend service\'s RAM climbs steadily until OOMKill every 6 hours. How do you find the memory leak?"',
            answer: 'Check metrics to confirm RSS growth vs GC sawtooth ➔ capture two heap snapshots/profiles separated by time (`diff` retained objects) ➔ look for unbounded caches, unclosed listeners/streams, or growing closures.',
            visual: { type: 'diagram', diagram: 'iv-memory-leak' }
        },
        {
            id: 'iv-4',
            topic: 'Debugging',
            prompt: '"A single SQL query worked in dev (100 rows) and takes 8 seconds in prod (5M rows). What do you run?"',
            answer: 'Run `EXPLAIN ANALYZE` to inspect the query plan: look for `Seq Scan` instead of `Index Scan`, missing foreign-key indexes, implicit type casts disabling indexes, or `OFFSET` deep-pagination scans.',
            visual: { type: 'diagram', diagram: 'index-leftmost' }
        },
        {
            id: 'iv-5',
            topic: 'API Design',
            prompt: 'REST vs GraphQL vs gRPC: how do you justify the choice in an architecture review?',
            answer: 'REST: universal HTTP caching, public APIs, simple CRUD. GraphQL: avoids over/under-fetching across complex UI clients (watch N+1 & query-depth DoS!). gRPC: binary Protobuf + HTTP/2 for high-speed internal microservices.',
            visual: { type: 'diagram', diagram: 'iv-api-styles' }
        },
        {
            id: 'iv-6',
            topic: 'API Design',
            prompt: 'Offset Pagination (`?page=500&limit=20`) vs **Cursor (Keyset) Pagination** (`?after=id`)',
            answer: 'Offset scans & discards `500*20 = 10,000` rows (slow!) and shifts/duplicates items when new rows arrive. Cursor uses indexed `WHERE (created_at, id) < (...) LIMIT 20`—constant O(log n) speed at any depth.',
            visual: { type: 'diagram', diagram: 'iv-cursor-paging' }
        },
        {
            id: 'iv-7',
            topic: 'API Design',
            prompt: 'Idempotent HTTP methods (`GET`, `PUT`, `DELETE`) vs Non-idempotent (`POST`, `PATCH`)',
            answer: 'Calling `PUT /users/5` 10 times leaves the exact same state as calling it once. `POST /orders` creates 10 orders unless protected by an `Idempotency-Key`.',
            visual: { type: 'diagram', diagram: 'idempotency-key' }
        },
        {
            id: 'iv-8',
            topic: 'Testing',
            prompt: 'The **Testing Pyramid**: Unit vs Integration vs E2E (and why mocking too much lies)',
            answer: 'Many fast Unit tests (pure logic), solid Integration tests (real test DB/Testcontainers + HTTP contract), few E2E tests (critical user journeys). Over-mocking DB/APIs passes tests while real queries break in prod.',
            visual: { type: 'diagram', diagram: 'iv-test-pyramid' }
        },
        {
            id: 'iv-9',
            topic: 'Testing',
            prompt: 'Unit Testing: **Mock** vs **Stub** vs **Fake** (e.g., Testcontainers / In-Memory DB)',
            answer: 'Stub returns canned values. Mock asserts *how* a dependency was called (brittle if overused). Fake is a working lightweight implementation (e.g. SQLite/Testcontainers Postgres) testing real behavior.',
            visual: { type: 'diagram', diagram: 'iv-test-pyramid' }
        },
        {
            id: 'iv-10',
            topic: 'Reliability',
            prompt: 'SLI vs SLO vs SLA vs **Error Budget**',
            answer: 'SLI = measured metric (e.g. `99.95%` non-5xx requests). SLO = internal reliability target (`99.9%`). SLA = legal customer contract with penalties. Error Budget = `100% - SLO`—when exhausted, freeze features and fix reliability.',
            visual: { type: 'diagram', diagram: 'iv-slo-error-budget' }
        },
        {
            id: 'iv-11',
            topic: 'Reliability',
            prompt: 'Why use **p95 / p99 Latency** instead of Average (Mean) Latency?',
            answer: 'Averages hide tail pain! If 99 requests take 10ms and 1 request stalls for 5,000ms, the average looks okay (~60ms) while p99 screams 5,000ms—which hits power users making multiple API calls.',
            visual: { type: 'diagram', diagram: 'iv-slo-error-budget' }
        },
        {
            id: 'iv-12',
            topic: 'Reliability',
            prompt: 'What makes a **Blameless Post-Mortem** effective after a production outage?',
            answer: 'Focus on systemic causes ("CI lacked a staging check", "alert threshold was missing"), NOT blaming individuals. Output: timeline, root cause (5 Whys), what went well, and tracked owner/date action items.',
            visual: { type: 'diagram', diagram: 'ir-picerl' }
        },
        {
            id: 'iv-13',
            topic: 'Code Quality',
            prompt: 'How do you give strong, constructive **Code Reviews** (beyond nitpicking formatting)?',
            answer: 'Automate formatting/linting in CI. In review, focus on: 1. Correctness & edge cases, 2. Security & authZ checks, 3. Data model & complexity, 4. Readability/maintainability—and label minor suggestions as `nit:`.',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        },
        {
            id: 'iv-14',
            topic: 'Code Quality',
            prompt: 'Feature Flags (Feature Toggles): why decouple **Deploy** from **Release**?',
            answer: 'Deploying dark code behind a flag lets teams merge small PRs continuously without long-lived merge conflicts, turn features on for 5% beta users, and disable broken features in 1 second without redeploying.',
            visual: { type: 'diagram', diagram: 'deploy-blue-canary' }
        },
        {
            id: 'iv-15',
            topic: 'Architecture',
            prompt: 'Clean Architecture / Dependency Inversion: why should business logic NEVER import SQL or HTTP frameworks?',
            answer: 'Core domain logic depends on small interfaces/ports, while DB/HTTP adapters implement them. You can test domain rules in milliseconds and swap databases/providers without rewriting business logic.',
            visual: { type: 'diagram', diagram: 'nominal-vs-structural' }
        },
        {
            id: 'iv-16',
            topic: 'Security Ops',
            prompt: '"If you join our team tomorrow, what are the first 5 security quick-wins you check on our web app?"',
            answer: '1. AuthZ / IDOR checks on endpoints, 2. Secrets in repo/env & lockfile CVEs, 3. Security headers (CSP, HSTS, `HttpOnly`/`SameSite` cookies), 4. Parameterized queries & SSRF blocks, 5. MFA/SSO & least-privilege cloud IAM.',
            visual: { type: 'diagram', diagram: 'zero-trust' }
        },
        {
            id: 'iv-17',
            topic: 'Behavioral',
            prompt: 'How do you answer ANY System Design or Senior question cleanly using the **Trade-Off Frame**?',
            answer: '1. Clarify scale/constraints (QPS, latency, security, team size) ➔ 2. Propose simplest clean baseline ➔ 3. Name 2 alternatives & explicit trade-offs ("I chose X over Y because Z") ➔ 4. Identify bottlenecks & failure modes.',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        },
        {
            id: 'iv-18',
            topic: 'Behavioral',
            prompt: 'What is the **STAR** formula (with the hidden 5th letter **L** that interviewers love)?',
            answer: 'Situation (brief context) ➔ Task (your responsibility) ➔ Action (what *YOU* specifically built/decided—use "I", not "we") ➔ Result (quantified impact: latency %, cost, incidents) ➔ **Learning** (what you\'d do differently).',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        },
        {
            id: 'iv-19',
            topic: 'Behavioral',
            prompt: '"Tell me about a time you disagreed with a teammate or manager on a technical decision."',
            answer: 'Show curiosity + data, not ego: "I documented the security/latency risk with a quick benchmark/prototype, aligned on shared goals, and either convinced them with evidence OR disagreed-and-committed cleanly."',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        },
        {
            id: 'iv-20',
            topic: 'Behavioral',
            prompt: '"How do you handle a situation where you have a strict deadline vs accumulating tech debt?"',
            answer: 'Never hide debt silently. Make an explicit, time-boxed trade-off with stakeholders: ship a well-scoped slice safely (never cut auth/security!) and file a concrete follow-up ticket with an agreed paydown plan.',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        },
        {
            id: 'iv-21',
            topic: 'Workplace',
            prompt: 'How do you explain a complex security risk (e.g. IDOR or Prompt Injection) to a non-technical Product Manager?',
            answer: 'Translate jargon into **Business Impact + Likelihood + Effort**: "Right now any logged-in user can change an invoice ID in the URL and download another customer\'s PDF (GDPR breach). Adding a 10-line ownership check fixes it today."',
            visual: { type: 'diagram', diagram: 'stride-model' }
        },
        {
            id: 'iv-22',
            topic: 'Workplace',
            prompt: 'Smart questions to ask the interviewer at the end (that signal senior engineering maturity)',
            answer: '"What does your deploy & rollback pipeline look like?", "What was the most interesting prod incident/bottleneck in the last 6 months?", "How do security reviews fit into feature sprints?", "What separates great engineers on this team?"',
            visual: { type: 'diagram', diagram: 'iv-star-tradeoff' }
        }
    ]
};
