import { svgCompare, svgPipeline, svgSequence, svgTriad, type Diagram } from './shared';

function tsPickOmit(): string {
    return svgCompare(
        'Pick<T, K>',
        'Keep ONLY keys K',
        'Subset of T',
        'Omit / Record',
        'Omit: drop K',
        'Record<K,V>: map',
        'var(--accent-brand)',
        'var(--accent-mint)'
    );
}

function rustOwn(): string {
    return svgCompare(
        'IMMUTABLE (&T)',
        'Many readers OK',
        'Zero data races',
        'MUTABLE (&mut T)',
        '1 exclusive writer',
        'Dropped at scope end',
        'var(--accent-sky)',
        'var(--accent-mint)'
    );
}

export const languagesUniversalDiagrams = {
    'val-vs-ref': (): string =>
        svgCompare(
            'VALUE / INLINE',
            'Copied on assign',
            'C# struct / Go / Rust',
            'OBJ REF BY VALUE',
            'obj.x=2 mutates',
            'obj=new does NOT',
            'var(--accent-mint)',
            'var(--accent-brand)'
        ),
    'nominal-vs-structural': (): string =>
        svgCompare(
            'NOMINAL (Java/Rust)',
            'Must share name/impl',
            'Explicit contract',
            'STRUCTURAL (TS/Go)',
            'Matches field shape',
            'Compile duck typing',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'ts-unknown-any': (): string =>
        svgCompare(
            'unknown (Safe)',
            'Must narrow first',
            'typeof / in / zod',
            'any / never',
            'any: unsafe off',
            'never: impossible',
            'var(--accent-mint)',
            'var(--accent-rose)'
        ),
    'ts-pick-omit': tsPickOmit,
    'ts-record': tsPickOmit,
    'variance-co-contra': (): string =>
        svgTriad(
            [
                { title: 'Covariant', sub: 'Read: Dog->Animal', color: 'var(--accent-mint)' },
                { title: 'Contravariant', sub: 'Fn param: Animal->Dog', color: 'var(--accent-sky)' },
                { title: 'Invariant', sub: 'Mutable List<T>', color: 'var(--accent-rose)' }
            ],
            'Type variance rules'
        ),
    'generics-mono-erasure': (): string =>
        svgTriad(
            [
                { title: 'Monomorph', sub: 'Rust/C++ · N copies', color: 'var(--accent-mint)' },
                { title: 'Reified', sub: 'C# · Kept at runtime', color: 'var(--accent-brand)' },
                { title: 'Erased', sub: 'Java/TS · Stripped', color: 'var(--accent-amber)' }
            ],
            'Generics implementation models'
        ),
    'closures-capture': (): string =>
        svgCompare(
            'CLOSURE ENV',
            'Captures outer vars',
            'Heap-allocated frame',
            'LOOP TRAP',
            'Shared var by ref',
            'Fix: per-iter binding',
            'var(--accent-brand)',
            'var(--accent-rose)'
        ),
    'tail-call-opt': (): string =>
        svgCompare(
            'NORMAL RECURSION',
            'Grows O(n) stack',
            'Stack overflow risk',
            'TAIL CALL (TCO)',
            'Reuses same frame',
            'O(1) stack space',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'errors-exc-result': (): string =>
        svgCompare(
            'EXCEPTIONS',
            'try / catch unwind',
            'Hidden exit paths',
            'RESULT<T, E>',
            'Value in signature',
            'Forced explicit check',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'sum-types-match': (): string =>
        svgCompare(
            'SUM TYPE (|)',
            'Ok(T) | Err(E)',
            'No impossible states',
            'EXHAUSTIVE MATCH',
            'Compiler verifies',
            'every variant handled',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'null-safety': (): string =>
        svgCompare(
            'UNCHECKED NULL',
            'NullPointerException',
            'Silent runtime crash',
            'OPTION<T> / T?',
            'Compiler forces',
            'null check first',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'event-loop': (): string =>
        svgPipeline(
            [
                { title: '1. Sync', sub: 'Call stack', color: 'var(--accent-brand)' },
                { title: '2. Microtask', sub: 'ALL Promises', color: 'var(--accent-mint)' },
                { title: '3. Macrotask', sub: '1 Timer / UI', color: 'var(--accent-amber)' }
            ],
            'Event loop execution order'
        ),
    'py-gil': (): string =>
        svgCompare(
            'THREADING (GIL)',
            '1 Python bytecode',
            'Good for I/O waits',
            'MULTIPROCESS',
            'Separate OS PIDs',
            'True CPU multi-core',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'rust-own': rustOwn,
    'rust-borrow': rustOwn,
    'py-gen': (): string =>
        svgCompare(
            'EAGER LIST [ ]',
            'Allocates all in RAM',
            'O(n) memory',
            'LAZY GEN / ITER',
            'Yields 1 by 1',
            'O(1) extra memory',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'immutability-cow': (): string =>
        svgCompare(
            'STRUCTURAL SHARE',
            'New root node',
            'Shares old branches',
            'COPY-ON-WRITE',
            'Share read-only',
            'Clone ONLY on write',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'reflection-macros': (): string =>
        svgCompare(
            'REFLECTION',
            'Runtime type inspect',
            'Flexible, slower',
            'MACROS / CODEGEN',
            'Compile-time AST',
            'Fast, type-checked',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'browser-crp': (): string =>
        svgPipeline(
            [
                { title: 'DOM+CSS', sub: 'Parse tree', color: 'var(--accent-sky)' },
                { title: 'Layout', sub: 'Geometry', color: 'var(--accent-rose)' },
                { title: 'Paint', sub: 'Pixels', color: 'var(--accent-amber)' },
                { title: 'Composite', sub: 'GPU 120fps', color: 'var(--accent-mint)' }
            ],
            'Browser critical rendering path'
        ),
    'css-layers': (): string =>
        svgPipeline(
            [
                { title: 'reset', sub: 'Lowest', color: 'var(--text-muted)' },
                { title: 'base', sub: 'Tokens', color: 'var(--accent-sky)' },
                { title: 'layout', sub: 'Grid', color: 'var(--accent-brand)' },
                { title: 'utils', sub: 'Highest', color: 'var(--accent-mint)' }
            ],
            'CSS cascade layers precedence'
        ),
    'cors-preflight': (): string =>
        svgSequence(
            'Browser',
            'API',
            [
                { dir: 'right', text: 'OPTIONS + Origin + Headers', color: 'var(--accent-amber)' },
                { dir: 'left', text: 'Access-Control-Allow-*', color: 'var(--accent-mint)' },
                { dir: 'right', text: 'Actual PUT/POST + JSON', color: 'var(--accent-brand)' }
            ],
            'CORS preflight sequence'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
