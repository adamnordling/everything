import { art, cols, flow, seq, term, type Scene } from './kit';

export const LANGUAGE_SCENES: Record<string, Scene> = {
    'lg-1': art(
        'C# struct / Rust: values ‹inline›\n[ (1,2) | (3,4) | (5,6) ]',
        'JS / Java / Python objects\n[ • | • | • ]\n  ↓   ↓   ↓\n (1,2) (3,4) (5,6)   ‹scattered on the heap›',
        'b = a\nstruct: ‹a copy›\nobject: ‹same thing›, two names'
    ),
    'lg-2': term(
        'function f(o) {',
        '  o.x = 2;          // same object',
        '  o = { x: 99 };    // local name only',
        '}',
        'const a = { x: 1 };',
        'f(a);',
        'a.x  →  ‹2›          // not 99, not 1'
    ),
    'lg-3': cols(
        '|Strong|Weak',
        '‹Static› | Rust, Java | C',
        '‹Dynamic› | Python: "5"+1 ‹errors› | JS: "5"+1 = ‹"51"›'
    ),
    'lg-4': term(
        'class Meter { v: number }',
        'class Feet  { v: number }',
        '# Java / Rust: ‹nominal›',
        'Meter m = new Feet();     ‹✖ different names›',
        '# TypeScript / Go: ‹structural›',
        'const m: Meter = new Feet();  ‹✔ same shape›'
    ),
    'lg-5': term(
        'let a: any = 5;',
        'a.foo.bar();        // compiles, ‹crashes›',
        'let u: unknown = 5;',
        'u.toFixed();        // ‹error›: narrow first',
        "if (typeof u === 'number') u.toFixed(); // ✔",
        'default: { const n: ‹never› = shape; }',
        '// errors when a new case is forgotten'
    ),
    'lg-6': term(
        'const dogs: Dog[] = [rex];',
        'const animals: Animal[] = dogs;   // covariant',
        'animals.push(‹new Cat()›);',
        'dogs[1].bark();                   // ‹a cat!›',
        '# read only: Dog[] → Animal[] is safe',
        '# parameter: (Animal) => void fits where',
        '#            (Dog) => void is wanted ‹contravariant›'
    ),
    'lg-7': art(
        'max<T>(a, b) used with int and string',
        'Rust / C++: ‹monomorphised›\nmax_int()   max_string()    two real functions',
        'C#: ‹reified›\nmax<T>, T still known while running',
        'Java / TS: ‹erased›\nmax(a, b)     T is gone'
    ),
    'lg-8': term(
        'fs = []',
        'for i in range(3):',
        '    fs.append(lambda: i)    # captures ‹i›, not 0',
        '[f() for f in fs]  →  ‹[2, 2, 2]›',
        '# fix',
        '    fs.append(lambda i=i: i)',
        '[f() for f in fs]  →  ‹[0, 1, 2]›'
    ),
    'lg-9': art(
        'return f(n-1)  as the last step',
        'no TCO (Python, Java, V8)\n[f5][f4][f3][f2][f1]… ‹stack overflow›',
        'TCO (Scheme, Elixir)\n[‹f›]   the same frame, again and again'
    ),
    'lg-10': term(
        '// exceptions',
        'const u = load(id);      // can it throw? ‹unseen›',
        '// errors as values (Rust)',
        'fn load(id) -> ‹Result›<User, DbError>',
        'let u = load(id)‹?›;       // exit is visible',
        '# Go',
        'u, ‹err› := load(id)',
        'if err != nil { return err }'
    ),
    'lg-11': term(
        'type Res =',
        "  | { kind: 'ok'; data: User }",
        "  | { kind: 'err'; msg: string };",
        'switch (r.kind) {',
        "  case 'ok':  show(r.data); break;",
        "  case 'err': warn(r.msg);  break;",
        '}',
        "# add 'loading' → ‹compiler points here›",
        '# data + error at once: ‹impossible›'
    ),
    'lg-12': term(
        'user.name              // null → ‹crash at runtime›',
        '// TypeScript strictNullChecks',
        'let u: User ‹| null›;',
        'u.name                 // ‹build error›',
        'u?.name ?? "guest"     // ✔',
        '# Rust: Option<User>, you must match None'
    ),
    'lg-13': art(
        'event loop, 1 thread\n[A][B][C][A][B]…    waiting on I/O is free',
        'one heavy loop in B\n[A][‹BBBBBBBBBBBBBBBB›]…  everyone waits',
        'threads across cores\ncore1: ‹BBBBBBBB›\ncore2: A C A C'
    ),
    'lg-14': term(
        "log('1'); setTimeout(() => log('4'));",
        "Promise.resolve().then(() => log('3'));",
        "log('2');",
        '# call stack first',
        '1',
        '2',
        '# then ‹all microtasks›',
        '‹3›',
        '# then one macrotask',
        '‹4›'
    ),
    'lg-15': art(
        '2 threads, I/O\nT1 run ‹wait…………› run\nT2     run ‹wait…………› run     overlaps ✔',
        '2 threads, CPU\nT1 ███   ███   ███\nT2    ███   ███   ███   one at a time: ‹no gain›',
        'multiprocessing\nP1 ███████\nP2 ███████              own GIL each'
    ),
    'lg-16': term(
        'let s = String::from("hi");',
        'let t = s;          // ownership ‹moves›',
        'print(s);           // ‹error›',
        'let a = &t; let b = &t;     // many readers ✔',
        'let m = &mut t;             // while a lives: ‹✖›',
        '# t goes out of scope → freed'
    ),
    'lg-17': term(
        'xs.iter().filter(|x| x % 2 == 0).sum()',
        '# compiles to',
        'loop: load, test, add, jump',
        '# same as your hand written for loop',
        '‹no heap, no virtual calls›'
    ),
    'lg-18': art(
        'eager: map then filter then take 2\n[1..1M] → ‹[1M new]› → ‹[500k new]› → 2',
        'lazy: one item through the whole chain\n1 → map → filter ✖',
        '2 → map → filter ✔ take (1)',
        '4 → map → filter ✔ take (2) → ‹stop›'
    ),
    'lg-19': art(
        'Bird\n └ Duck\n    └ RubberDuck   inherits fly()… ‹oops›',
        'change Bird → every subclass may break',
        'composition\nRubberDuck = ‹Floats› + ‹Squeaks›\nDuck       = Floats + Flies + Quacks'
    ),
    'lg-20': art(
        'v1 = [ A | B | C ]',
        'change B\nv1 → [ A | B | C ]\nv2 → [ A | ‹B′› | C ]   A and C are ‹shared›',
        'v1 is still intact: safe to pass around'
    ),
    'lg-21': cols(
        '|Reflection|Macros / codegen',
        'Happens | at ‹runtime› | at ‹build›',
        'Typo found | in production | by the compiler',
        'Speed | lookups cost | plain code',
        'Tree shaking | hard | works'
    ),
    'lg-22': term(
        'a = [[1], [2]]',
        'b = copy.copy(a)',
        'b[0].append(9);  a  →  ‹[[1, 9], [2]]›',
        'c = copy.deepcopy(a)  # fully separate',
        'def f(x=[]): x.append(1); return x',
        'f()  →  [1]',
        'f()  →  ‹[1, 1]›        # the default is reused'
    ),
    'lg-23': flow(
        'DOM + CSSOM | what exists, how it looks',
        '‹Layout› | width, top change: redo from here',
        '‹Paint› | color changes: redo from here',
        '‹Composite› | transform, opacity: only this, on the GPU'
    ),
    'lg-24': term(
        '@layer base, components, utilities;',
        '@layer components { #nav .btn { color: red } }',
        '@layer utilities  { .blue { color: blue } }',
        '# <a class="btn blue">',
        '→ ‹blue›: the later layer wins,',
        '  even against an id selector'
    ),
    'lg-25': seq(
        'app.com (browser)|api.com',
        '0>1 ‹OPTIONS›: PUT with JSON, may I?',
        '1>0 Allow-Origin: app.com, Allow-Methods: PUT',
        '0>1 PUT /user',
        '1>0 200 + Allow-Origin',
        '0: header missing → browser ‹hides the reply›'
    ),
    'lg-26': term(
        'type U = { id: number; name: string; pw: string };',
        "‹Pick›<U, 'id' | 'name'>   → { id; name }",
        "‹Omit›<U, 'pw'>            → { id; name }",
        '‹Partial›<U>               → { id?; name?; pw? }',
        "‹Record›<'a' | 'b', U>     → { a: U; b: U }"
    )
};

export const SQL_SCENES: Record<string, Scene> = {
    'sql-queries-1': art(
        'customers        orders\n1 Ada            10  cust 1\n2 Bo             11  cust 1\n3 Cy             12  cust 2',
        '‹INNER›\nAda 10\nAda 11\nBo  12',
        '‹LEFT›\nAda 10\nAda 11\nBo  12\n‹Cy  NULL›'
    ),
    'sql-queries-2': art(
        'LEFT JOIN\nAda 10\nBo  12\nCy  NULL\nDi  NULL',
        'WHERE o.id IS NULL\n‹~Ada 10›\n‹~Bo  12›\nCy  NULL\nDi  NULL',
        'result: ‹Cy, Di›  never ordered'
    ),
    'sql-queries-3': art(
        'LEFT JOIN\nAda paid\nBo  open\nCy  NULL',
        "WHERE o.status = 'paid'\nAda paid\n‹~Bo  open›\n‹~Cy  NULL›      NULL = 'paid' is not true",
        "ON … AND o.status = 'paid'\nAda paid\nBo  ‹NULL›\nCy  NULL        all customers kept"
    ),
    'sql-queries-4': art(
        'dept  salary\nIT    50\nIT    20\nIT    60\nHR    40',
        'WHERE salary > 30   (rows)\nIT 50\n‹~IT 20›\nIT 60\nHR 40',
        'GROUP BY dept\nIT  count 2\nHR  count 1',
        'HAVING count > 1    (groups)\nIT  2\n‹~HR  1›'
    ),
    'sql-queries-5': term(
        'email: a@x, b@x, a@x, NULL',
        'COUNT(*)               → ‹4›',
        'COUNT(email)           → ‹3›   # NULL skipped',
        'COUNT(DISTINCT email)  → ‹2›'
    ),
    'sql-queries-6': flow(
        '1. FROM / JOIN | gather rows',
        '2. WHERE | filter rows',
        '3. GROUP BY |',
        '4. HAVING | filter groups',
        '5. ‹SELECT› | aliases are born here',
        '6. ORDER BY | may use the alias',
        '7. LIMIT |'
    ),
    'sql-queries-7': art(
        'salary: 90 90 70 50',
        'inner: MAX = ‹90›',
        'WHERE salary < 90 → ‹~90› ‹~90› 70 50',
        'MAX of the rest = ‹70›',
        'DENSE_RANK: 90→1, 90→1, ‹70→2›'
    ),
    'sql-queries-8': art(
        'a@x\nb@x\na@x\nc@x\na@x',
        'GROUP BY email\na@x  3\nb@x  1\nc@x  1',
        'HAVING COUNT(*) > 1\n‹a@x  3›\n‹~b@x  1›\n‹~c@x  1›'
    ),
    'sql-queries-9': cols(
        'score|ROW_NUMBER|RANK|DENSE_RANK',
        '95 | 1 | 1 | 1',
        '95 | 2 | ‹1› | ‹1›',
        '80 | 3 | ‹3› | ‹2›'
    ),
    'sql-queries-10': art(
        'cust  date\nAda   Jan\nAda   Mar\nBo    Feb',
        'PARTITION BY cust ORDER BY date DESC\nAda   Mar  ‹rn 1›\nAda   Jan  rn 2\n─────\nBo    Feb  ‹rn 1›',
        'WHERE rn = 1\nAda   Mar\nBo    Feb'
    ),
    'sql-queries-11': term(
        '# banned ids: (2, NULL)',
        'SELECT … WHERE id NOT IN (2, NULL)',
        'for id 1:  1 <> 2     → true',
        '           1 <> NULL  → ‹unknown›',
        'true AND unknown      → ‹not true›',
        '→ ‹0 rows›',
        'NOT EXISTS (…)        → 1, 3 ✔'
    ),
    'sql-queries-12': art(
        'A: 1 2 3       B: 3 4',
        '‹UNION›:      1 2 3 4       sorts or hashes',
        '‹UNION ALL›:  1 2 3 ‹3› 4     just appends'
    )
};

export const DESIGN_SCENES: Record<string, Scene> = {
    'software-design-1': term(
        'class Account { #balance = 0; }   // ‹encapsulation›',
        'account.deposit(50);              // ‹abstraction›',
        'class Savings ‹extends› Account {}   // inheritance',
        'for (s of shapes) s.area();       // ‹polymorphism›',
        '# Circle and Square answer the same call'
    ),
    'software-design-2': cols(
        '|Principle|Smell it fixes',
        '‹S› | single responsibility | a class doing five jobs',
        '‹O› | open / closed | editing a switch per type',
        '‹L› | Liskov substitution | subclass that surprises',
        '‹I› | interface segregation | forced empty methods',
        '‹D› | dependency inversion | logic imports the DB'
    ),
    'software-design-3': term(
        'class Square ‹extends› Rectangle',
        'function test(r: Rectangle) {',
        '  r.setWidth(5);',
        '  r.setHeight(4);',
        '  expect(r.area()).toBe(20);',
        '}',
        'test(new Rectangle())  ✔ 20',
        'test(new Square())     ‹✖ 16›'
    ),
    'software-design-4': art(
        "if (type === 'card') …\nelse if (type === 'swish') …\nelse if …          grows forever",
        'checkout(cart, ‹strategy›)',
        'checkout(cart, payByCard)\ncheckout(cart, paySwish)\nnew method = new object, checkout ‹unchanged›'
    ),
    'software-design-5': term(
        "‹Factory›:  createParser('csv')  → CsvParser",
        "‹Builder›:  new Query().from('u')",
        "                    .where('age>18').limit(5)",
        '‹Singleton›: Config.instance      // one, global',
        '# test A changes it, test B ‹breaks›'
    ),
    'software-design-6': art(
        '‹Observer›\nstore ──▶ header\n      ──▶ cart      all told when it changes',
        '‹Adapter›\nyou → pay(amount) → [adapter] → bank.cents()',
        '‹Decorator›\nlogged( cached( fetchUser ) )\nsame signature, extra behaviour'
    ),
    'software-design-7': art(
        '‹tight coupling›\nA ═ B ═ C\n ╲  ║  ╱\n    D        change one, fix four',
        '‹low coupling›\nA ─▶ [interface] ◀─ B',
        '‹low cohesion›: utils { tax, email, resize }\n‹high cohesion›: invoice { total, tax, lines }'
    ),
    'software-design-8': term(
        "test('adds', () => expect(add(2,3)).toBe(5))",
        '‹✖ RED›     add is not defined',
        'const add = () => 5',
        '‹✔ GREEN›   smallest thing that passes',
        "test('adds more', …add(1,1) → 2)  ‹✖›",
        'const add = (a, b) => a + b        ‹✔›',
        '‹REFACTOR›  clean up, tests stay green'
    ),
    'software-design-9': term(
        'function price(q) { return q > 10 ? q*9 : q*10 }',
        "test('runs', () => { price(20) })",
        'coverage: ‹100%›     asserts: ‹nothing›',
        '# useful:',
        'price(10) → 100    ‹edge›',
        'price(11) → 99     ‹edge›',
        'payment fails → user is not charged'
    ),
    'software-design-10': art(
        '‹Scrum›\n| sprint 1: 2 weeks | sprint 2 |\n plan → build → review → retro',
        '‹Kanban›\nTo do      Doing (max 2)   Done\n[E][F]     [C][D]          [A][B]',
        'Doing full → ‹finish before starting›'
    ),
    'software-design-11': term(
        '$ git push',
        '✔ install        ✔ lint + type check',
        '✔ test           ✔ build artifact',
        '✔ scan           ✔ deploy ‹staging›',
        '✔ release ‹production›',
        '✖ error rate up → ‹roll back› to last artifact'
    ),
    'software-design-12': flow(
        '‹Shortcut› | copy-paste to hit the date',
        'Interest | every change now takes 3 places',
        'Measure | ‹bugs, lead time, incidents›',
        'Argue | “this costs 2 days per feature”',
        'Repay in steps | alongside the features'
    )
};
