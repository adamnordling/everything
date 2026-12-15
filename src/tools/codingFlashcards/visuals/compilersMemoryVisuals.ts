import { svgCompare, svgGrid4, svgPipeline, wrapSvg, type Diagram } from './shared';

export const compilersMemoryDiagrams = {
    'compiler-pipeline': (): string =>
        svgPipeline(
            [
                { title: 'Lexer', sub: 'Tokens', color: 'var(--accent-sky)' },
                { title: 'Parser', sub: 'AST', color: 'var(--accent-brand)' },
                { title: 'IR (SSA)', sub: 'Optimize', color: 'var(--accent-amber)' },
                { title: 'Machine', sub: 'Native Bin', color: 'var(--accent-mint)' }
            ],
            'Compiler pipeline'
        ),
    'aot-vs-jit': (): string =>
        svgCompare(
            'AOT (Rust/C++)',
            'Native binary upfront',
            'Fast cold start',
            'JIT (V8 / JVM)',
            'Profile hot loops',
            'Compile + Inline Cache',
            'var(--accent-mint)',
            'var(--accent-amber)'
        ),
    'static-dynamic-type': (): string =>
        svgCompare(
            'STATIC CHECK',
            'Verified at compile',
            'Zero type tag RAM',
            'DYNAMIC CHECK',
            'Value carries tag',
            'Checked at runtime',
            'var(--accent-brand)',
            'var(--accent-amber)'
        ),
    'static-dynamic-link': (): string =>
        svgCompare(
            'STATIC (.a/.lib)',
            'Copied into binary',
            'Zero external deps',
            'DYNAMIC (.so/.dll)',
            'Loaded by OS loader',
            'Shared RAM pages',
            'var(--accent-mint)',
            'var(--accent-sky)'
        ),
    'static-dynamic-dispatch': (): string =>
        svgCompare(
            'STATIC DISPATCH',
            'Direct call address',
            'Can inline (fast)',
            'DYNAMIC (vtable)',
            'Runtime ptr lookup',
            'Polymorphic flex',
            'var(--accent-mint)',
            'var(--accent-amber)'
        ),
    'stack-heap': (): string =>
        svgCompare(
            'STACK (LIFO)',
            'SP bump (1 instr)',
            'Thread-local, auto-free',
            'HEAP (Dynamic)',
            'malloc / GC trace',
            'Long-lived, pointer hop',
            'var(--accent-mint)',
            'var(--accent-amber)'
        ),
    'raii-gc-rc': (): string =>
        svgGrid4(
            [
                { title: 'Manual (C)', sub: 'Fast · Use-after-free risk', color: 'var(--accent-rose)' },
                { title: 'RAII (Rust/C++)', sub: 'Deterministic drop · Zero GC', color: 'var(--accent-mint)' },
                { title: 'Ref-Count (Py)', sub: 'Instant · Leaks cycles', color: 'var(--accent-amber)' },
                { title: 'Tracing GC (JVM)', sub: 'Handles cycles · Pause/RAM', color: 'var(--accent-brand)' }
            ],
            'Memory management models'
        ),
    'virtual-memory-tlb': (): string =>
        svgPipeline(
            [
                { title: 'Virt Addr', sub: 'Process ptr', color: 'var(--accent-brand)' },
                { title: 'MMU / TLB', sub: 'Fast cache', color: 'var(--accent-mint)' },
                { title: 'Page Table', sub: 'OS map / Fault', color: 'var(--accent-amber)' },
                { title: 'Phys RAM', sub: '4KB frame', color: 'var(--accent-sky)' }
            ],
            'Virtual memory translation'
        ),
    'cache-locality': (): string =>
        svgCompare(
            'ARRAY [1][2][3][4]',
            'Contiguous in RAM',
            '64B Cache Line HIT',
            'LINKED LIST',
            '[1]-> [2]-> [3]',
            'Random RAM stalls',
            'var(--accent-mint)',
            'var(--accent-rose)'
        ),
    'false-sharing': (): string =>
        wrapSvg(
            `
            <rect x="20" y="18" width="280" height="56" rx="6" fill="var(--bg-surface)" stroke="var(--accent-rose)"/>
            <text x="160" y="33" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-rose)">SAME 64-BYTE CACHE LINE (BOUNCES!)</text>
            <rect class="cf-svg-pulse-box" x="42" y="42" width="108" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-amber)"/>
            <text x="96" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-amber)">Core 0 writes X</text>
            <rect class="cf-svg-pulse-box" x="170" y="42" width="108" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-sky)"/>
            <text x="224" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-sky)">Core 1 writes Y</text>
        `,
            'CPU cache line false sharing'
        ),
    'branch-prediction': (): string =>
        svgCompare(
            'SORTED DATA',
            'Predictable branch',
            'Pipeline stays FULL',
            'RANDOM DATA',
            '~50% mispredicts',
            '15-stage pipeline FLUSH',
            'var(--accent-mint)',
            'var(--accent-rose)'
        ),
    'syscall-ring': (): string =>
        svgPipeline(
            [
                { title: 'Ring 3', sub: 'User App', color: 'var(--accent-brand)' },
                { title: 'Syscall Trap', sub: 'Save regs', color: 'var(--accent-amber)' },
                { title: 'Ring 0', sub: 'Kernel I/O', color: 'var(--accent-rose)' }
            ],
            'User space to kernel syscall transition'
        ),
    'zero-copy-io': (): string =>
        svgCompare(
            'STANDARD I/O (4×)',
            'Disk->Kern->User',
            'User->Kern->NIC',
            'ZERO-COPY (sendfile)',
            'Disk -> Page Cache',
            'DMA straight to NIC',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'abi-calling-conv': (): string =>
        svgCompare(
            'API (Source)',
            'fn add(a, b)',
            'Compile-time names',
            'ABI (Binary)',
            'Regs · Stack · Pad',
            'u64 before u8 = 16B',
            'var(--accent-brand)',
            'var(--accent-sky)'
        ),
    endianness: (): string =>
        svgCompare(
            'LITTLE-ENDIAN (x86)',
            '0x1234 -> [34][12]',
            'LSB at lowest addr',
            'BIG-ENDIAN (Net)',
            '0x1234 -> [12][34]',
            'MSB first (TCP/IP)',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'ieee754-float': (): string =>
        svgCompare(
            'IEEE-754 FLOAT',
            '0.1 + 0.2 = 0.30004',
            'Base-2 rounding error',
            'MONEY SAFE',
            'Integer cents/ore',
            'or fixed Decimal',
            'var(--accent-rose)',
            'var(--accent-mint)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
