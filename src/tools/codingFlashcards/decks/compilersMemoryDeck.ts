import type { FlashcardDeck } from '../types';

export const COMPILERS_MEMORY_DECK: FlashcardDeck = {
    id: 'cs-compilers-memory',
    category: 'cs',
    categoryLabel: 'CS Under-the-Hood',
    title: 'Compilers, Runtimes & Memory',
    subtitle: 'Static vs dynamic internals, AOT/JIT, virtual memory, CPU caches & syscalls',
    cards: [
        {
            id: 'cm-1',
            topic: 'Compilers',
            prompt: 'What are the core pipeline stages inside a modern compiler (LLVM, rustc, GCC)?',
            answer: 'Source ➔ Lexer (Tokens) ➔ Parser (AST) ➔ Semantic Analysis (Types) ➔ IR (LLVM/SSA) ➔ Optimizer ➔ Machine Code.',
            visual: { type: 'diagram', diagram: 'compiler-pipeline' }
        },
        {
            id: 'cm-2',
            topic: 'Runtimes',
            prompt: 'AOT Compilation vs Bytecode Interpreter vs JIT Compilation (V8 / JVM)',
            answer: 'AOT emits native machine code ahead of time (fast start). Interpreters execute AST/bytecode directly. JIT compiles hot loops at runtime using live type feedback (and deoptimizes if assumptions break).',
            visual: { type: 'diagram', diagram: 'aot-vs-jit' }
        },
        {
            id: 'cm-3',
            topic: 'Static vs Dynamic',
            prompt: 'Compile-time (Static) vs Runtime (Dynamic) checking: what actually happens in each?',
            answer: 'Static verifies types, memory layout, and dead branches BEFORE execution (zero runtime tag overhead). Dynamic carries type tags on values and resolves/checks them on the fly during execution.',
            visual: { type: 'diagram', diagram: 'static-dynamic-type' }
        },
        {
            id: 'cm-4',
            topic: 'Static vs Dynamic',
            prompt: 'Static Linking (.a / .lib) vs Dynamic Linking (.so / .dll)',
            answer: 'Static copies library machine code straight into your binary (bigger file, zero external deps). Dynamic loads shared libraries at launch/runtime via the OS loader (smaller binaries, shared RAM pages, DLL/version risk).',
            visual: { type: 'diagram', diagram: 'static-dynamic-link' }
        },
        {
            id: 'cm-5',
            topic: 'Static vs Dynamic',
            prompt: 'Static Dispatch (monomorphization) vs Dynamic Dispatch (vtable)',
            answer: "Static resolves the exact function address at compile time (can inline, faster). Dynamic looks up a pointer inside an object's vtable at runtime (enables runtime polymorphism, blocks most inlining).",
            visual: { type: 'diagram', diagram: 'static-dynamic-dispatch' }
        },
        {
            id: 'cm-6',
            topic: 'Memory',
            prompt: 'Stack vs Heap memory: allocation speed, lifetime & fragmentation',
            answer: 'Stack is LIFO per thread—allocating is just moving the stack pointer (1 CPU instruction, auto-freed). Heap is global dynamic memory—needs an allocator (malloc/GC), can fragment, and requires pointer indirection.',
            visual: { type: 'diagram', diagram: 'stack-heap' }
        },
        {
            id: 'cm-7',
            topic: 'Memory',
            prompt: 'Compare Manual (C), Ownership/RAII (Rust/C++), Ref-Counting (Python/Swift) & Tracing GC (Java/Go/JS)',
            answer: 'Manual: fast, prone to use-after-free. Ownership: compile-time deterministic drop, zero runtime cost. Ref-Counting: instant free, leaks reference cycles. Tracing GC: stops/traces live graph, handles cycles, trades RAM & pause time.',
            visual: { type: 'diagram', diagram: 'raii-gc-rc' }
        },
        {
            id: 'cm-8',
            topic: 'Memory',
            prompt: 'Why is a Tracing Garbage Collector (like JVM/Go/V8) faster at allocation than `malloc`, yet uses more RAM?',
            answer: "Generational bump-pointer allocation is O(1) until the nursery fills; however, GCs need 2–3x headroom so they don't run constantly.",
            visual: { type: 'diagram', diagram: 'raii-gc-rc' }
        },
        {
            id: 'cm-9',
            topic: 'Virtual Memory',
            prompt: 'How does Virtual Memory + MMU + TLB translate a pointer to physical RAM?',
            answer: "Every process sees private virtual addresses. The CPU's MMU checks the TLB cache first; on a TLB miss, it walks OS Page Tables in RAM to map Virtual Page ➔ Physical Frame (or triggers a Page Fault).",
            visual: { type: 'diagram', diagram: 'virtual-memory-tlb' }
        },
        {
            id: 'cm-10',
            topic: 'Virtual Memory',
            prompt: 'Minor Page Fault vs Major Page Fault: why does it matter in production?',
            answer: 'Minor: page is already in RAM (just not mapped in your page table yet—microseconds). Major: page must be fetched from SSD/disk swap (milliseconds—1,000x slower, causes massive latency spikes).',
            visual: { type: 'diagram', diagram: 'virtual-memory-tlb' }
        },
        {
            id: 'cm-11',
            topic: 'CPU & Cache',
            prompt: 'Why does iterating a contiguous array beat a linked list by 10–50x even though both are O(n)?',
            answer: 'CPUs fetch 64-byte Cache Lines, not single bytes. Contiguous arrays get hardware prefetching & L1/L2 cache hits; linked lists pointer-chase random RAM addresses (~100ns stalls).',
            visual: { type: 'diagram', diagram: 'cache-locality' }
        },
        {
            id: 'cm-12',
            topic: 'CPU & Cache',
            prompt: 'What is "False Sharing" across CPU cores and how do you fix it?',
            answer: 'Two threads on different cores edit two unrelated variables that happen to sit on the SAME 64-byte cache line—forcing constant cache invalidation. Fix by padding/aligning (`alignas(64)`) per-thread counters.',
            visual: { type: 'diagram', diagram: 'false-sharing' }
        },
        {
            id: 'cm-13',
            topic: 'CPU & Cache',
            prompt: 'Why does sorting an array sometimes make a conditional `if (arr[i] > 128)` loop 3–4x faster?',
            answer: 'CPU Branch Prediction! Random data causes ~50% branch mispredictions, flushing the 14–20 stage instruction pipeline. Sorted data makes branches ~99% predictable.',
            visual: { type: 'diagram', diagram: 'branch-prediction' }
        },
        {
            id: 'cm-14',
            topic: 'Kernel',
            prompt: 'User Space (Ring 3) vs Kernel Space (Ring 0): what costs CPU cycles during a syscall?',
            answer: 'Apps run unprivileged in Ring 3. Reading files/sockets requires a syscall trap into Ring 0, saving registers, validating buffers, and flushing/isolating speculative state (expensive at high frequency).',
            visual: { type: 'diagram', diagram: 'syscall-ring' }
        },
        {
            id: 'cm-15',
            topic: 'Kernel',
            prompt: 'What is Zero-Copy I/O (`sendfile`, `mmap`, `io_uring`) and why do web servers use it?',
            answer: 'Standard `read()+write()` copies data 4 times (Disk -> Kernel -> User -> Kernel -> NIC). Zero-copy routes bytes straight from Kernel page cache to NIC DMA, skipping user-space copies.',
            visual: { type: 'diagram', diagram: 'zero-copy-io' }
        },
        {
            id: 'cm-16',
            topic: 'Low-Level',
            prompt: 'What is an ABI (Application Binary Interface) and why does it differ from an API?',
            answer: 'API = source-level contract (function names/types). ABI = binary-level contract (register calling conventions, struct padding/alignment, name mangling, stack layout) so compiled modules interoperate.',
            visual: { type: 'diagram', diagram: 'abi-calling-conv' }
        },
        {
            id: 'cm-17',
            topic: 'Low-Level',
            prompt: 'Little-Endian vs Big-Endian (Network Byte Order)',
            answer: 'Little-Endian (x86/ARM) stores the least-significant byte at the lowest address (`0x1234` -> `34 12`). Network protocols (TCP/IP) use Big-Endian (`12 34`).',
            visual: { type: 'diagram', diagram: 'endianness' }
        },
        {
            id: 'cm-18',
            topic: 'Low-Level',
            prompt: 'Why does `0.1 + 0.2 !== 0.3` in IEEE-754 floating point, and what should you use for money?',
            answer: 'Binary base-2 floats cannot represent `1/10` or `1/5` finitely (just like `1/3` in decimal), leaving rounding error. Store money as integer minor units (cents/öre) or fixed-point `Decimal`.',
            visual: { type: 'diagram', diagram: 'ieee754-float' }
        },
        {
            id: 'cm-19',
            topic: 'Compilers',
            prompt: 'Struct Memory Alignment & Padding: why can reordering struct fields shrink RAM usage?',
            answer: 'CPUs align fields to multiples of their size (e.g., 8-byte `u64` on 8-byte boundaries). `{ u8, u64, u8 }` takes 24 bytes with padding; `{ u64, u8, u8 }` packs into 16 bytes.',
            visual: { type: 'diagram', diagram: 'abi-calling-conv' }
        },
        {
            id: 'cm-20',
            topic: 'Runtimes',
            prompt: 'What is "Inline Caching" / "Hidden Classes (Shapes)" in JS engines like V8?',
            answer: 'V8 attaches hidden shape descriptors to objects with identical property order so property access compiles to a fixed memory offset instead of a slow dictionary hash lookup.',
            visual: { type: 'diagram', diagram: 'aot-vs-jit' }
        },
        {
            id: 'cm-21',
            topic: 'Memory',
            prompt: 'What is an Arena (Bump) Allocator and why do compilers & game engines love it?',
            answer: 'Allocates one large block upfront and bumps a single pointer forward for objects with the same lifetime—then frees ALL of them in O(1) at once with zero per-object `free()` overhead.',
            visual: { type: 'diagram', diagram: 'stack-heap' }
        },
        {
            id: 'cm-22',
            topic: 'Compilers',
            prompt: 'Dead Code Elimination & Escape Analysis: what can a compiler optimize away?',
            answer: 'Escape Analysis proves an object never outlives its function and promotes it from Heap to Stack (zero GC). Dead Code Elimination strips unreachable branches and unused computations.',
            visual: { type: 'diagram', diagram: 'compiler-pipeline' }
        }
    ]
};
