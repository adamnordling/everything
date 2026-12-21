import { art, cols, flow, seq, type Scene } from './kit';

export const SYSTEM_DESIGN_SCENES: Record<string, Scene> = {
    'sd-1': seq(
        'Client|Node A|Node B',
        '0>1 write x=2',
        '1: ‹partition›: cannot reach B',
        '1>0 CP: refuse, stay consistent',
        '1>0 or AP: accept, B still says x=1',
        '1: healed. Else: still a trade',
        '1>2 sync copy: ‹slower›, consistent',
        '1>2 async copy: ‹faster›, briefly stale'
    ),
    'sd-2': art(
        'L4 sees: IP + port\nclient ══▶ [L4] ══▶ server    (bytes untouched)',
        'L7 ends TLS and reads HTTP\nclient ──▶ [‹L7›: GET /api/x, cookie]',
        '[L7] /api/*    ──▶ api servers\n     /images/* ──▶ static servers\n     too many  ──▶ ‹429›'
    ),
    'sd-3': art(
        'hash % 4:  key 10 → server ‹2›\nadd a 5th: 10 % 5 → server ‹0›   most keys move',
        'ring\n      A\n   k1    k2\n  C        B        key → next node clockwise',
        'add D between A and B\nonly keys on that arc move to ‹D›',
        'virtual nodes: each server appears many times\nso load stays even'
    ),
    'sd-4': seq(
        'App|Cache|DB',
        '0>1 aside: get → ‹miss›',
        '0>2 read',
        '0>1 fill cache',
        '0>1 write-through: write',
        '1>2 ‹at once›, then confirm',
        '0>1 write-back: write → ok at once',
        '1>2 ‹later›, in a batch (crash = loss)'
    ),
    'sd-5': art(
        'hot key expires ‹12:00:00›',
        '10 000 requests ─▶ cache ✖ ─▶ ‹DB› 🔥',
        'singleflight\n1 request ─▶ DB,  9 999 ‹wait for it›',
        'or: refresh early at random\nor: serve stale while revalidating'
    ),
    'sd-6': art(
        '‹penetration›: id=999999999 does not exist\nrequest ─▶ cache ✖ ─▶ DB ✖  every time',
        'Bloom filter: “definitely not there”\nrequest ─▶ [filter] ✖   DB untouched',
        '‹avalanche›: all keys TTL = 3600\nat 13:00 everything expires at once',
        'TTL = 3600 + ‹random jitter›\nexpiry spreads out'
    ),
    'sd-7': art(
        '‹token bucket› cap 5, +1/s\n[●●●●●]   burst of 5 passes',
        '[     ]   6th → ‹429›, then 1 per second',
        '‹leaky bucket›: queue drains at a fixed rate\n▒▒▒▒▒ → · · · · ·',
        '‹sliding window›: count the last 60 s\nno double burst at the minute edge'
    ),
    'sd-8': art(
        'queue\n[job3][job2][job1] ─▶ worker A takes job1',
        'ACK → job1 ‹deleted›, worker B gets job2',
        'pub/sub log\n[e1][e2][e3]  kept on disk',
        'billing reads at ‹e3›\nanalytics reads at ‹e1›   both get all events'
    ),
    'sd-9': seq(
        'Client|API|Database',
        '0>1 pay 100, Idempotency-Key ‹k7›',
        '1>2 charge + save k7 (atomic)',
        '1>0 ‹~200 OK lost›',
        '0>1 retry: pay 100, key k7',
        '1>2 k7 seen?',
        '1>0 same answer, ‹charged once›'
    ),
    'sd-10': seq(
        'Service|Breaker|Payments',
        '0>2 call → timeout',
        '0>2 retry after 1s, 2s, 4s + ‹jitter›',
        '1: errors high: ‹OPEN›',
        '0>1 call',
        '1>0 fail at once, threads free',
        '1: after 30 s: ‹HALF-OPEN›',
        '1>2 one test call ✔ → CLOSED'
    ),
    'sd-11': art(
        'replicas\nwrites ─▶ [primary A-Z]\nreads  ─▶ [copy A-Z] [copy A-Z]',
        'sharding\n‹A-H›        ‹I-P›        ‹Q-Z›\nwrites spread out',
        'query across shards\n‹ask all three›, merge: the price'
    ),
    'sd-12': seq(
        'You|Primary|Replica',
        '0>1 save new name',
        '1>2 replicating… (lag)',
        '0>2 reload → ‹old name!›',
        '0>1 fix: read from primary for a few s',
        '1>0 new name ✔',
        '0>2 or: wait until replica reaches LSN 812'
    ),
    'sd-13': seq(
        'Browser|CDN|Origin',
        '0>1 /assets/app.‹a1b2›.js',
        '1>0 cached, ‹immutable› 1 year',
        '0>1 /index.html',
        '1>2 changed?  (max-age=0, revalidate)',
        '2>1 new version → app.‹c3d4›.js',
        '1>0 users update at once'
    ),
    'sd-14': cols(
        'Signal|Looks like|Answers',
        '‹Metric› | errors 0.1% → 7% | is something wrong?',
        '‹Trace› | api 20 ms → db ‹4 s› | where?',
        '‹Log› | “lock timeout on orders” | why?'
    ),
    'sd-15': art(
        'modular monolith\n[ orders | billing | users ]\nfunction calls, one transaction, one deploy',
        'microservices\n[orders] ~net~ [billing] ~net~ [users]',
        'now you own: timeouts, retries,\n‹distributed transactions›, 3 pipelines',
        'split when a part really needs its own\n‹scaling›, failure isolation or team'
    ),
    'sd-16': seq(
        'Orchestrator|Payment|Stock|Shipping',
        '0>1 charge ✔',
        '0>2 reserve ✔',
        '0>3 book courier ‹✖›',
        '0>2 compensate: ‹release› stock',
        '0>1 compensate: ‹refund›',
        '0: consistent again, no global lock'
    ),
    'sd-17': seq(
        'App|Database|Relay|Kafka',
        '0>1 BEGIN: insert order',
        '0>1 insert ‹outbox› event, COMMIT',
        '2>1 any unsent events?',
        '1>2 OrderCreated',
        '2>3 publish',
        '2>1 mark sent (crash? sent again)'
    ),
    'sd-18': art(
        'producer 1000/s ─▶ [queue] ─▶ consumer 100/s',
        'unbounded\n[▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓…  ‹out of memory›',
        'bounded\n[▓▓▓▓▓] full → tell producer ‹slow down›',
        'or ‹drop› / sample what can be lost'
    ),
    'sd-19': seq(
        'Client|API|Queue|Worker',
        '0>1 POST /video',
        '1>2 enqueue job 42',
        '1>0 ‹202 Accepted›, id 42 (50 ms)',
        '2>3 job 42, encoding for minutes',
        '0>1 GET /jobs/42 → 60%',
        '0>1 GET /jobs/42 → ‹done›'
    ),
    'sd-20': seq(
        'Orchestrator|Load balancer|App',
        '0>2 SIGTERM',
        '2: /readyz now ‹503›',
        '1>2 stops sending new requests',
        '2: finishes the 12 in flight',
        '2>0 exit 0, nothing dropped',
        '0>2 /healthz failing instead → ‹restart›'
    ),
    'sd-21': art(
        'UUIDv4: random\n[ . x . . x . x . . x ]   inserts ‹everywhere›',
        'pages split, cache misses',
        'UUIDv7: time first\n[ . . . . . . . . ‹x x x› ]  inserts at the end'
    ),
    'sd-22': flow(
        '‹Forward proxy› | [your PCs] ─▶ proxy ─▶ internet',
        'hides and filters the ‹clients› | company web filter',
        '‹Reverse proxy› | internet ─▶ proxy ─▶ [your servers]',
        'hides the ‹servers› | TLS, cache, WAF, routing'
    )
};
