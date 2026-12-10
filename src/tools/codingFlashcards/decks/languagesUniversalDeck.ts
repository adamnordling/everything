import type { FlashcardDeck } from '../types';

export const LANGUAGES_UNIVERSAL_DECK: FlashcardDeck = {
    id: 'languages-universal',
    category: 'languages',
    categoryLabel: 'Languages, Systems & AI',
    title: 'Programming Languages & Runtimes',
    subtitle: 'Cross-language concepts & differences: C/Rust, Java/C#, JS/TS, Python & Go',
    cards: [
        {
            id: 'lg-1',
            topic: 'Memory Model',
            prompt: 'Value Types vs Reference Types across languages (C#/Go/Rust vs Python/JS/Java)',
            answer: 'C#/Go/Rust let you place structs inline by value on the stack/array (zero pointer hop). JS/Python/Java heap-allocate almost all objects and pass references (except JS/Java primitives).',
            visual: { type: 'diagram', diagram: 'val-vs-ref' }
        },
        {
            id: 'lg-2',
            topic: 'Memory Model',
            prompt: 'Pass-by-Value vs Pass-by-Reference vs "Pass-by-Object-Reference" (Python/JS/Java)',
            answer: "Python, JS, and Java ALWAYS pass object references BY VALUE: mutating `obj.x = 2` inside a function mutates the caller's object, while reassigning `obj = newObj` does NOT.",
            visual: { type: 'diagram', diagram: 'val-vs-ref' }
        },
        {
            id: 'lg-3',
            topic: 'Type Systems',
            prompt: 'Static vs Dynamic Typing AND Strong vs Weak Typing (they are orthogonal!)',
            answer: 'Static/Dynamic = WHEN types are checked (compile vs runtime). Strong/Weak = whether implicit coercions happen (`"5" + 1 = "51"` in JS = weak; Python raises `TypeError` = dynamic yet strong).',
            visual: { type: 'diagram', diagram: 'static-dynamic-type' }
        },
        {
            id: 'lg-4',
            topic: 'Type Systems',
            prompt: 'Nominal Typing (Java, C#, Rust, C++) vs Structural Typing (TypeScript, Go interfaces)',
            answer: 'Nominal: two types with identical fields are incompatible unless explicitly named/inherited. Structural: "duck typing at compile time"—any value with matching shape satisfies the type.',
            visual: { type: 'diagram', diagram: 'nominal-vs-structural' }
        },
        {
            id: 'lg-5',
            topic: 'Type Systems',
            prompt: 'TypeScript `unknown` vs `any` vs `never`',
            answer: '`any` turns off type checking (unsafe). `unknown` is the type-safe top type (must narrow before use). `never` is the empty bottom type (exhaustiveness checks & functions that never return).',
            visual: { type: 'diagram', diagram: 'ts-unknown-any' }
        },
        {
            id: 'lg-6',
            topic: 'Type Systems',
            prompt: 'Covariance vs Contravariance vs Invariance (why mutable arrays are invariant)',
            answer: "Read-only outputs can be Covariant (`Dog[]` -> `Animal[]`). Function parameters are Contravariant. Mutable collections MUST be Invariant so you can't push a `Cat` into a `Dog[]` via an `Animal[]` alias.",
            visual: { type: 'diagram', diagram: 'variance-co-contra' }
        },
        {
            id: 'lg-7',
            topic: 'Generics',
            prompt: 'Generics: Monomorphization (Rust, C++) vs Reified (C#) vs Type Erasure (Java, TypeScript)',
            answer: 'Rust/C++ generate specialized machine code per type (zero runtime cost, bigger binary). C# preserves generic types at runtime. Java/TS erase types—TS removes ALL types at JS emit.',
            visual: { type: 'diagram', diagram: 'generics-mono-erasure' }
        },
        {
            id: 'lg-8',
            topic: 'Functions',
            prompt: 'How do **Closures** work across JS, Python, Go & Rust (and the classic loop-variable trap)?',
            answer: 'Closures capture outer lexical bindings into a heap struct/env. Trap: capturing a shared loop variable by reference (fixed in modern Go 1.22+ and JS `let`, still bites Python lambdas without default arg binding).',
            visual: { type: 'diagram', diagram: 'closures-capture' }
        },
        {
            id: 'lg-9',
            topic: 'Functions',
            prompt: "What is Tail Call Optimization (TCO) and which mainstream languages do or don't do it?",
            answer: 'When the final step of a function is returning `f(x)`, TCO reuses the current stack frame (O(1) stack). Functional langs (Scheme/Erlang/Elixir) guarantee it; Python/Java/JS (except Safari) do NOT.',
            visual: { type: 'diagram', diagram: 'tail-call-opt' }
        },
        {
            id: 'lg-10',
            topic: 'Error Handling',
            prompt: 'Exceptions (`try/catch`) vs Explicit Error Values (`Result<T, E>` in Rust / `(val, err)` in Go)',
            answer: 'Exceptions keep happy paths clean but hide control-flow exits and add unwinding cost. `Result`/`err` makes every failure path visible in the type signature and prevents silent unhandled throws.',
            visual: { type: 'diagram', diagram: 'errors-exc-result' }
        },
        {
            id: 'lg-11',
            topic: 'Type Systems',
            prompt: 'Algebraic Data Types (Sum Types / Discriminated Unions) + Exhaustive Pattern Matching',
            answer: 'Models "either A or B" (`enum` in Rust, `type Res = Ok | Err` in TS) with compiler-checked `switch`/`match`—eliminating impossible states and `null` flags.',
            visual: { type: 'diagram', diagram: 'sum-types-match' }
        },
        {
            id: 'lg-12',
            topic: 'Safety',
            prompt: 'How do modern languages fix Tony Hoare\'s "Billion-Dollar Mistake" (`null` / `nullptr`)?',
            answer: 'Instead of allowing any pointer to be `null` silently, Rust uses `Option<T>`, TS uses `strictNullChecks` (`T | null`), and C#/Kotlin require explicit `?` nullable annotations.',
            visual: { type: 'diagram', diagram: 'null-safety' }
        },
        {
            id: 'lg-13',
            topic: 'Concurrency',
            prompt: 'Single-Threaded Event Loop (JS / Node / Python `asyncio`) vs Multi-Core Threads (Go / Rust / Java)',
            answer: 'Event loops excel at high-concurrency I/O with zero lock bugs, but ONE synchronous CPU loop blocks the whole server. Go goroutines / Rust Tokio / Java Virtual Threads spread work across all cores.',
            visual: { type: 'diagram', diagram: 'event-loop' }
        },
        {
            id: 'lg-14',
            topic: 'Concurrency',
            prompt: 'JS Event Loop Execution Order: Sync vs Microtasks (`Promise`) vs Macrotasks (`setTimeout`)',
            answer: '1. Drain Sync Call Stack ➔ 2. Drain ALL Microtasks (`Promise.then`, `queueMicrotask`) ➔ 3. Run ONE Macrotask (`setTimeout`, I/O) / UI Paint ➔ repeat.',
            visual: { type: 'diagram', diagram: 'event-loop' }
        },
        {
            id: 'lg-15',
            topic: 'Concurrency',
            prompt: "Python's GIL: why is `threading` fast for `requests.get()` yet useless for pure CPU math?",
            answer: "CPython's Global Interpreter Lock allows only 1 thread to run Python bytecode at once (and releases during I/O syscalls/C extensions). Use `multiprocessing` or Rust/C extensions for CPU-bound Python.",
            visual: { type: 'diagram', diagram: 'py-gil' }
        },
        {
            id: 'lg-16',
            topic: 'Rust',
            prompt: "Rust's 3 Ownership rules & Borrowing (`&T` vs `&mut T`)",
            answer: 'Every value has 1 owner and drops at scope end. At any moment you can have EITHER many immutable `&T` readers OR one exclusive `&mut T` writer—eliminating data races at compile time.',
            visual: { type: 'diagram', diagram: 'rust-borrow' }
        },
        {
            id: 'lg-17',
            topic: 'Rust',
            prompt: 'What does "Zero-Cost Abstraction" mean in C++ and Rust?',
            answer: 'High-level ergonomics (iterators, `Option`, generics, traits) compile down to the exact same tight assembly loop you would write by hand—no heap allocations or virtual calls.',
            visual: { type: 'diagram', diagram: 'rust-own' }
        },
        {
            id: 'lg-18',
            topic: 'Iteration',
            prompt: 'Eager Lists vs Lazy Iterators / Generators (`yield` in Python/JS, `.iter()` in Rust, LINQ in C#)',
            answer: 'Eager pipelines allocate intermediate arrays at every `.map().filter()` step. Lazy iterators pull items 1-by-1 through the chain in O(1) extra memory and short-circuit on `.take(5)`.',
            visual: { type: 'diagram', diagram: 'py-gen' }
        },
        {
            id: 'lg-19',
            topic: 'Architecture',
            prompt: 'Composition + Interfaces/Traits vs Deep Inheritance Hierarchies',
            answer: 'Deep class inheritance couples subclasses to brittle parent changes ("fragile base class"). Modern langs (Rust, Go, TS) favor Composition + small behavior traits/interfaces.',
            visual: { type: 'diagram', diagram: 'nominal-vs-structural' }
        },
        {
            id: 'lg-20',
            topic: 'Data',
            prompt: 'Immutability & Structural Sharing / Copy-on-Write (CoW)',
            answer: 'Instead of mutating shared objects in place (hard-to-track bugs), return a new wrapper sharing unchanged branches/bytes—or CoW clones only if a write actually occurs.',
            visual: { type: 'diagram', diagram: 'immutability-cow' }
        },
        {
            id: 'lg-21',
            topic: 'Metaprogramming',
            prompt: 'Runtime Reflection (Java/C#/Python) vs Compile-Time Macros & Codegen (Rust/Go)',
            answer: 'Reflection inspects/invokes types dynamically at runtime (flexible, slower, breaks tree-shaking). Compile-time macros/codegen generate typed code before build (fast, caught by compiler).',
            visual: { type: 'diagram', diagram: 'reflection-macros' }
        },
        {
            id: 'lg-22',
            topic: 'Data',
            prompt: 'Shallow Copy vs Deep Copy (and the hidden Python mutable default argument trap)',
            answer: 'Shallow copy duplicates only top-level pointers (nested arrays/dicts are still shared!). In Python, `def f(x=[])` evaluates `[]` ONCE at function definition, sharing it across calls.',
            visual: { type: 'diagram', diagram: 'val-vs-ref' }
        },
        {
            id: 'lg-23',
            topic: 'Web Platform',
            prompt: 'Browser Critical Rendering Path: DOM + CSSOM ➔ Layout (Reflow) ➔ Paint ➔ Composite',
            answer: 'Changing `width`/`top` triggers expensive Layout + Paint. Animating `transform` or `opacity` skips both and runs directly on the GPU Compositor thread at 120+ FPS.',
            visual: { type: 'diagram', diagram: 'browser-crp' }
        },
        {
            id: 'lg-24',
            topic: 'Web Platform',
            prompt: 'CSS Cascade Layers (`@layer`) vs Specificity Wars',
            answer: '`@layer reset, base, layout, components, utilities;` guarantees later layers override earlier ones regardless of selector weight—no `!important` hacks needed.',
            visual: { type: 'diagram', diagram: 'css-layers' }
        },
        {
            id: 'lg-25',
            topic: 'Web Platform',
            prompt: 'CORS (Cross-Origin Resource Sharing): why does a preflight `OPTIONS` request happen?',
            answer: 'Browsers enforce Same-Origin Policy. Non-simple requests (custom headers, `PUT`/`DELETE`, `application/json`) trigger an `OPTIONS` preflight asking the server for `Access-Control-Allow-*` headers.',
            visual: { type: 'diagram', diagram: 'cors-preflight' }
        },
        {
            id: 'lg-26',
            topic: 'Type Systems',
            prompt: 'TypeScript Utility Types: `Pick<T, K>`, `Omit<T, K>`, `Partial<T>` & `Record<K, V>`',
            answer: '`Pick`/`Omit` slice keys from `T`; `Partial` makes every property optional; `Record<K, V>` defines a typed dictionary mapping keys `K` to values `V`.',
            visual: { type: 'diagram', diagram: 'ts-pick-omit' }
        }
    ]
};
