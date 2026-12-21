import { art, cols, flow, seq, term, type Scene } from './kit';

export const COMPILER_SCENES: Record<string, Scene> = {
    'cm-1': flow(
        'Source | x = 2 * 3',
        '‹Lexer› | ID(x) = NUM(2) * NUM(3)',
        '‹Parser› | AST: assign(x, mul(2, 3))',
        '‹Semantic analysis› | x is int',
        '‹IR› (SSA) | %1 = mul 2, 3',
        '‹Optimizer› | %1 = 6',
        '‹Machine code› | mov eax, 6'
    ),
    'cm-2': cols(
        '|AOT|Interpreter|JIT',
        'Before running | compile all | nothing | nothing',
        'Start up | ‹fast› | ‹fast› | warming up',
        'Hot loop | native | ‹slow› | compiled at runtime',
        'Types change | n/a | fine | ‹deoptimise›'
    ),
    'cm-3': term(
        '// static',
        'let n: number = "five";',
        '‹error at build›: nothing ever ran',
        '# dynamic',
        'def add(a): return a + 1',
        'add(2)       # tag says int, ok',
        'add("five")  # ‹TypeError while running›'
    ),
    'cm-4': art(
        'static\n\napp.exe [ your code | ‹libssl copy› ]\nbig, runs anywhere',
        'dynamic\n\napp.exe [ your code ] ──▶ ‹libssl.dll›\nsmall, needs the library present',
        'patch libssl\n\nstatic: ‹rebuild every app›\ndynamic: replace one file'
    ),
    'cm-5': art(
        'static: monomorphised\n\narea::<Circle>()  → call ‹0x4010›\narea::<Square>()  → call ‹0x4080›\nknown at build, can inline',
        'dynamic\n\nshape ──▶ ‹vtable› ──▶ area()',
        'same line: shape.area()\nCircle vtable → 0x4010\nSquare vtable → 0x4080   decided ‹at runtime›'
    ),
    'cm-6': art(
        'stack               heap\n[main]',
        'call f()\n[main]\n[‹f: x, y›]           move one pointer',
        'new Object()\n[main]\n[f: ptr ─────────▶ ‹{ object }›   allocator searches',
        'return from f\n[main]\n‹~[f]› freed at once   { object } stays until\n                      freed or collected'
    ),
    'cm-7': cols(
        'Model|Frees when|Risk or cost',
        'Manual (C) | you call free | ‹use after free›',
        'Ownership (Rust) | owner leaves scope | ‹borrow checker›',
        'Ref counting | count hits 0 | ‹cycles leak›',
        'Tracing GC | collector runs | ‹pauses›, extra RAM'
    ),
    'cm-8': art(
        'nursery\n[a][b][c]‹▲›..........    new = bump the pointer',
        '[a][b][c][d][e][f]‹▲›....',
        'full → copy the survivors\n[a][‹~b›][‹~c›][‹~d›][e][‹~f›]',
        'nursery empty again\n‹▲›....................   dead ones cost nothing',
        'price: keep ‹2–3x› headroom'
    ),
    'cm-9': seq(
        'CPU|TLB|Page table|RAM',
        '0>1 virtual page 7?',
        '1: ‹miss›',
        '0>2 walk the page table',
        '2>0 page 7 = frame 42',
        '0>1 remember 7 → 42',
        '0>3 read frame 42',
        '0>1 page 7 again',
        '1>0 ‹hit›: frame 42 at once'
    ),
    'cm-10': seq(
        'Program|Kernel|Disk',
        '0>1 touch page: not mapped',
        '1: ‹minor›: already in RAM, just map it (µs)',
        '1>0 continue',
        '0>1 touch page: swapped out',
        '1>2 ‹major›: read it from disk',
        '2>1 milliseconds later…',
        '1>0 continue, ~1000x slower'
    ),
    'cm-11': art(
        'array, one 64 byte line\n‹[1][2][3][4][5][6][7][8]›  1 miss, then 7 hits',
        'linked list\n[1]···········[2]···[3]···········[4]',
        'each arrow: ‹miss› (~100 ns)',
        'same O(n), very different time'
    ),
    'cm-12': art(
        'one cache line\n[ ‹a› (core 1) | ‹b› (core 2) ]',
        'core 1 writes a → core 2 line ‹invalid›',
        'core 2 writes b → core 1 line ‹invalid›\n…ping-pong, although nothing is shared',
        'pad them apart\n[ a | pad ]  [ b | pad ]   ‹no more ping-pong›'
    ),
    'cm-13': art(
        'unsorted: 12 200 7 180 90 250\nif > 128:  n  y  n  y  n  y   ‹unpredictable›',
        'wrong guess → pipeline ‹flushed›\n[fetch][decode][…][✖✖✖]',
        'sorted: 7 12 90 180 200 250\nif > 128:  n  n  n  y  y  y   ‹one change›',
        'predictor right ~99% → several times faster'
    ),
    'cm-14': seq(
        'App (ring 3)|Kernel (ring 0)',
        '0: read(fd, buf)',
        '0>1 ‹syscall› trap',
        '1: save registers, check the pointer',
        '1: copy data into buf',
        '1>0 return',
        '0: caches colder: ‹batch› your calls'
    ),
    'cm-15': art(
        'read + write: ‹4 copies›\ndisk → kernel → ‹user› → kernel → NIC',
        'sendfile\ndisk → ‹page cache› ─────────▶ NIC',
        'the app never touches the bytes\nless CPU, fewer switches'
    ),
    'cm-16': cols(
        '|API|ABI',
        'Level | ‹source› code | ‹compiled› binary',
        'Says | names and types | registers, padding, stack',
        'Break it | does not compile | ‹crashes› or garbage',
        'Fix | edit code | recompile'
    ),
    'cm-17': art(
        'value ‹0x1234›',
        'address:        100  101\nlittle endian:  ‹34›   12    (x86, ARM)',
        'address:        100  101\nbig endian:     ‹12›   34    (network order)',
        'htons() swaps before sending'
    ),
    'cm-18': term(
        '> 0.1 + 0.2',
        '‹0.30000000000000004›',
        '# 0.1 in binary: 0.000110011001100… forever',
        '> 0.1 + 0.2 === 0.3',
        'false',
        '> (10 + 20) / 100     # count in cents',
        '‹0.3›'
    ),
    'cm-19': art(
        '{ a: u8, b: u64, c: u8 }\n[a‹.......›][bbbbbbbb][c‹.......›]   24 bytes',
        '{ b: u64, a: u8, c: u8 }\n[bbbbbbbb][ac‹......›]               16 bytes'
    ),
    'cm-20': art(
        'p1 = {x, y}   p2 = {x, y}\nboth have shape ‹S1: x@0, y@8›',
        'first p.x: look up, ‹remember S1 → 0›',
        'next p.x with S1: read offset 0 directly',
        'p3 = {y, x}: ‹new shape› → slow path again'
    ),
    'cm-21': art(
        'arena [....................]\n       ▲',
        'alloc A, B, C: bump the pointer\n[‹AAA›‹BB›‹CCCC›...........]\n          ▲',
        'request done: reset ▲ to the start\n[....................]   ‹all freed at once›'
    ),
    'cm-22': term(
        'function f() {',
        '  const p = { x: 1 };     // never leaves f',
        "  if (false) log('no');",
        '  return p.x;',
        '}',
        '# ‹escape analysis›: p goes on the stack',
        '# ‹dead code›: the if is removed',
        'function f() { return 1; }'
    )
};

export const OS_SCENES: Record<string, Scene> = {
    'od-1': art(
        '‹process›: own memory\n[ A: MBs ]   [ B: MBs ]   cannot see each other',
        '‹threads›: inside one process\n[ heap shared | stack1 | stack2 ]',
        '‹coroutines›: many per thread\nthread: ~~~~~~~~~~~~~~~~ 10 000 tasks, bytes each'
    ),
    'od-2': art(
        '‹concurrency›, 1 core\ncore1: A B A B A B',
        '‹parallelism›, 2 cores\ncore1: A A A A\ncore2: B B B B     same instant'
    ),
    'od-3': seq(
        'Thread A|Shared|Thread B',
        '0>1 count++ (no lock)',
        '2>1 count++ (no lock)',
        '1: ‹data race›: an update is lost',
        '0>1 locked read: seat free?',
        '2>1 locked read: seat free?',
        '0>1 locked write: book',
        '2>1 locked write: book',
        '1: every access locked, still ‹race condition›'
    ),
    'od-4': cols(
        'Primitive|Lets in|Waiting threads',
        'Mutex | ‹1›, the owner | sleep',
        'Semaphore | ‹N› permits | sleep',
        'Spinlock | 1 | ‹burn CPU›',
        'RwLock | ‹many readers› or 1 writer | sleep'
    ),
    'od-5': seq(
        'Thread 1|Lock A|Lock B|Thread 2',
        '0>1 lock A ✔',
        '3>2 lock B ✔',
        '0>2 lock B … waits',
        '3>1 lock A … waits',
        '1: ‹circular wait›: deadlock forever',
        '0>1 fix: both take ‹A first›, then B',
        '3>1 lock A … waits, but T1 can finish'
    ),
    'od-6': seq(
        'Thread 1|Memory|Thread 2',
        '0>1 read top = A',
        '2>1 pop A, pop B',
        '2>1 push ‹A› back',
        '0>1 CAS(top, A → B)',
        '1: top is A, so it ‹succeeds›',
        '1: but B is gone: ‹ABA› corruption',
        '1: fix: version counter beside the pointer'
    ),
    'od-7': seq(
        'Executor|Your task|OS (epoll)',
        '0>1 run',
        '1>2 await read(): tell me when ready',
        '1>0 ‹Pending›, state saved, thread freed',
        '0: runs other tasks',
        '2>0 socket ready',
        '0>1 resume after the await',
        '1>0 Ready(result)'
    ),
    'od-8': art(
        'blocking: one thread per socket\nT1→s1 ‹zz›  T2→s2 ‹zz›  T3→s3 ‹zz› … T10000',
        'epoll: one loop watches all\nloop ◀── { s1 s2 s3 … s100000 }',
        'data arrives on s2 and s7\nloop ◀── ‹ready: s2, s7›   handle only those'
    ),
    'od-9': art(
        'B+tree write: find the page, change it\n      [30]\n     /    \\\n [10 ‹20›]  [30 40]     random disk write',
        'LSM write: append\nlog → ‹MemTable› (RAM)',
        'MemTable full → flush\n[SSTable 3][SSTable 2][SSTable 1]   sequential',
        'read: MemTable, then SSTables newest first\nlater ‹compaction› merges them'
    ),
    'od-10': seq(
        'Transaction|WAL (disk)|Data pages',
        '0>2 change page in RAM',
        '0>1 append: debit, credit',
        '0>1 COMMIT + fsync  ‹durable now›',
        '2: ‹power cut›, pages never written',
        '1>2 replay committed records',
        '2: balances correct ✔'
    ),
    'od-11': seq(
        'Reader (tx 10)|Row versions|Writer (tx 11)',
        '1: v1 balance=100 (by tx 5)',
        '0>1 read → 100',
        '2>1 update: add ‹v2 = 50›, keep v1',
        '0>1 read again → ‹still 100›, no waiting',
        '2>1 commit',
        '1: new transactions see 50; vacuum drops v1'
    ),
    'od-12': cols(
        'Level|Same row read twice|New rows appear',
        'Read Committed | ‹may differ› | may',
        'Repeatable Read | same | may (Postgres: ‹no›)',
        'Serializable | same | ‹no›, may abort and retry'
    ),
    'od-13': art(
        'index (a, b, c) is sorted by a first\n(1,5,x) (1,9,x) (2,3,x) (2,5,x) (3,5,x)',
        'WHERE a = 2\n(1,5) (1,9) ‹(2,3) (2,5)› (3,5)     jump there',
        'WHERE a = 2 AND b = 5\n(1,5) (1,9) (2,3) ‹(2,5)› (3,5)',
        'WHERE b = 5\n‹(1,5)› (1,9) (2,3) ‹(2,5)› ‹(3,5)›   scattered: scan all'
    ),
    'od-14': art(
        'SELECT name WHERE email = ?\nindex(email) ─▶ row pointer ─▶ ‹table› ─▶ name',
        'index(email) INCLUDE (name)\nindex leaf: [email | ‹name›]',
        '‹Index Only Scan›: the table is never touched'
    ),
    'od-15': term(
        'posts = Post.all()            # query 1',
        'for p in posts: p.author.name',
        'SELECT * FROM users WHERE id = 1',
        'SELECT * FROM users WHERE id = 2',
        '… ‹100 more queries›',
        '# fix',
        'SELECT * FROM users WHERE id ‹IN (1,2,…)›',
        '‹2 queries› in total'
    ),
    'od-16': seq(
        'User A|Row (v=1)|User B',
        '0>1 pessimistic: SELECT … FOR UPDATE',
        '2>1 same: ‹waits›',
        '0>1 commit → B continues',
        '0>1 optimistic: read v=1',
        '2>1 read v=1',
        '0>1 UPDATE … WHERE v=1 → v=2 ✔',
        '2>1 UPDATE … WHERE v=1 → ‹0 rows›, retry'
    ),
    'od-17': art(
        'no pool: every request\nTCP + TLS + auth + new backend  ‹30 ms›',
        '1000 requests → 1000 backends × 10 MB\n‹database falls over›',
        'pool\n1000 app requests ─▶ [pool: ‹20 warm›] ─▶ DB'
    ),
    'od-18': art(
        '3NF\norders(id, ‹customer_id›)   customers(id, name)',
        'rename a customer: ‹one row› changes',
        'denormalised\norders(id, customer_id, ‹customer_name›)',
        'reads skip the JOIN\nrename: ‹update many rows› or go stale'
    ),
    'od-19': art(
        'Redis 16 GB\nparent table ──▶ [p1][p2][p3][p4]',
        'fork(): copy only the ‹page table›\nparent ──▶ [p1][p2][p3][p4] ◀── child',
        'parent writes to p2\nparent ──▶ [‹p2′›]\nchild  ──▶ [p2]      only that 4 KB copied'
    ),
    'od-20': flow(
        'Thread A running | warm caches',
        'Timer interrupt | enter the kernel',
        'Save A’s registers and stack pointer |',
        'Scheduler picks B |',
        'New process? | ‹TLB› flushed or retagged',
        'Restore B | ‹cold caches›: the hidden cost'
    ),
    'od-21': art(
        'Low:    [‹lock›....\nHigh:          wants lock → waits',
        'Medium preempts Low\nMedium: ████████████\nHigh:   ‹still waiting›  (inverted)',
        'priority inheritance\nLow runs ‹as High› → releases the lock',
        'High runs, Medium waits its turn'
    ),
    'od-22': cols(
        'Need|Pick',
        'money, joins, unknown queries | ‹SQL› (default)',
        'sub-millisecond cache | ‹key-value› (Redis)',
        'varying document shapes | ‹document› store',
        'huge time-series writes | ‹wide column›'
    )
};
