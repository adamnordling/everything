import { svgCompare, svgPipeline, svgTriad, wrapSvg, type Diagram } from './shared';

function bigOHash(): string {
    return wrapSvg(
        `
        <line x1="28" y1="76" x2="170" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
        <line x1="28" y1="14" x2="28" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
        <path d="M 30 74 Q 70 68 165 18" fill="none" stroke="var(--accent-rose)" stroke-width="1.5" stroke-dasharray="3 2"/>
        <path d="M 30 72 Q 90 54 165 46" fill="none" stroke="var(--accent-sky)" stroke-width="2"/>
        <line x1="30" y1="68" x2="165" y2="68" stroke="var(--accent-mint)" stroke-width="2"/>
        <text x="184" y="28" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-mint)">O(1) Hash / Bitwise</text>
        <text x="184" y="48" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-sky)">O(log n) / O(n log n)</text>
        <text x="184" y="68" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-rose)">O(n) / O(n²) Worst</text>
    `,
        'Big-O complexity curves'
    );
}

export const algosNeetcodeDiagrams = {
    'big-o-hash': bigOHash,
    'big-o-binary': bigOHash,
    'big-o-sort': bigOHash,
    'stack-queue': (): string =>
        wrapSvg(
            `
            <rect x="20" y="16" width="120" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="80" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">STACK (LIFO)</text>
            <rect x="44" y="37" width="72" height="14" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
            <rect x="44" y="55" width="72" height="14" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
            <rect x="180" y="16" width="120" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="240" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">QUEUE (FIFO)</text>
            <rect x="192" y="44" width="26" height="20" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
            <rect x="224" y="44" width="26" height="20" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
            <rect x="256" y="44" width="26" height="20" rx="3" fill="rgba(16,185,129,0.2)" stroke="var(--accent-mint)"/>
        `,
            'Stack LIFO vs Queue FIFO'
        ),
    'nc-two-pointers': (): string =>
        wrapSvg(
            `
            <rect x="30" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
            <text x="52" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-mint)">1</text>
            <rect x="82" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <text x="104" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">3</text>
            <rect x="134" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <text x="156" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">4</text>
            <rect x="186" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <text x="208" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">7</text>
            <rect x="238" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
            <text x="260" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-brand)">9</text>
            <text x="52" y="72" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">L ➔</text>
            <text x="260" y="72" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">← R</text>
        `,
            'Two pointers converging'
        ),
    'nc-sliding-window': (): string =>
        wrapSvg(
            `
            <rect x="28" y="26" width="42" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="49" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">a</text>
            <rect class="cf-svg-pulse-box" x="76" y="18" width="144" height="42" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-width="1.8"/>
            <text x="100" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">b</text>
            <text x="148" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">c</text>
            <text x="196" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">d</text>
            <rect x="228" y="26" width="42" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="249" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">e</text>
            <text x="160" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-brand)">Expand R ➔ · Shrink L when invalid</text>
        `,
            'Sliding window subarray'
        ),
    'nc-monotonic-stack': (): string =>
        wrapSvg(
            `
            <rect x="30" y="44" width="30" height="28" rx="3" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <rect x="70" y="22" width="30" height="50" rx="3" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
            <rect x="110" y="38" width="30" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
            <rect class="cf-svg-pulse-box" x="150" y="14" width="30" height="58" rx="3" fill="var(--accent-mint)" opacity="0.28" stroke="var(--accent-mint)"/>
            <text x="242" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">Next Greater</text>
            <text x="242" y="54" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Pop smaller items</text>
            <text x="242" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">in O(n) total</text>
        `,
            'Monotonic stack next greater element'
        ),
    'nc-fast-slow': (): string =>
        wrapSvg(
            `
            <line x1="28" y1="46" x2="128" y2="46" stroke="var(--border-bold)" stroke-width="2"/>
            <circle cx="44" cy="46" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
            <circle cx="96" cy="46" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
            <circle cx="176" cy="46" r="28" fill="none" stroke="var(--accent-amber)" stroke-width="2"/>
            <circle cx="148" cy="46" r="7" fill="var(--accent-mint)"/>
            <circle class="cf-svg-pulse-box" cx="204" cy="46" r="7" fill="var(--accent-rose)"/>
            <text x="262" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-mint)">Slow +1</text>
            <text x="262" y="54" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-rose)">Fast +2</text>
            <text x="262" y="70" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">Collide = Cycle</text>
        `,
            'Floyd cycle detection fast and slow pointers'
        ),
    'nc-binary-ans': (): string =>
        svgPipeline(
            [
                { title: 'F F F', sub: 'Too small', color: 'var(--accent-rose)' },
                { title: '[First T]', sub: 'Optimal Min', color: 'var(--accent-mint)' },
                { title: 'T T T', sub: 'Valid range', color: 'var(--accent-brand)' }
            ],
            'Binary search on monotonic answer space'
        ),
    'nc-prefix-sum': (): string =>
        svgPipeline(
            [
                { title: 'prefix[i]', sub: 'Running sum', color: 'var(--accent-brand)' },
                { title: 'sum - k', sub: 'Target delta', color: 'var(--accent-amber)' },
                { title: 'Map[delta]', sub: 'O(1) hits', color: 'var(--accent-mint)' }
            ],
            'Prefix sums plus hashmap'
        ),
    'nc-heap-topk': (): string =>
        svgCompare(
            'MIN-HEAP (Size K)',
            'Root = Kth largest',
            'O(n log K) · O(K) RAM',
            'TWO HEAPS',
            'MaxHeap <= MinHeap',
            'O(log n) Median',
            'var(--accent-mint)',
            'var(--accent-brand)'
        ),
    'bfs-dfs': (): string =>
        svgCompare(
            'BFS (Queue)',
            'Level by level',
            'Shortest unweighted',
            'DFS (Stack/Rec)',
            'Go deep first',
            'Pre / In / Post-order',
            'var(--accent-mint)',
            'var(--accent-brand)'
        ),
    'nc-dijkstra': (): string =>
        svgTriad(
            [
                { title: 'BFS', sub: 'Unweighted O(V+E)', color: 'var(--accent-mint)' },
                { title: 'Dijkstra', sub: 'Weights >= 0', color: 'var(--accent-brand)' },
                { title: 'Bellman-Ford', sub: 'Neg edges O(VE)', color: 'var(--accent-amber)' }
            ],
            'Shortest path algorithms'
        ),
    'nc-topo-sort': (): string =>
        svgPipeline(
            [
                { title: 'in_deg=0', sub: 'Queue init', color: 'var(--accent-mint)' },
                { title: 'Pop Node', sub: 'Decr neighbors', color: 'var(--accent-brand)' },
                { title: 'Count<N?', sub: 'Cycle check', color: 'var(--accent-rose)' }
            ],
            'Kahns topological sort'
        ),
    'nc-union-find': (): string =>
        svgCompare(
            'FIND(x)',
            'Path Compression',
            'Flattens parent tree',
            'UNION(a, b)',
            'Union by Rank',
            '~O(1) amortized',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'nc-trie': (): string =>
        wrapSvg(
            `
            <circle cx="160" cy="20" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
            <line x1="160" y1="28" x2="112" y2="48" stroke="var(--border-bold)" stroke-width="1.5"/>
            <line x1="160" y1="28" x2="208" y2="48" stroke="var(--border-bold)" stroke-width="1.5"/>
            <circle cx="112" cy="48" r="9" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
            <text x="112" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">a</text>
            <circle cx="208" cy="48" r="9" fill="var(--bg-surface)" stroke="var(--accent-sky)"/>
            <text x="208" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-sky)">o</text>
            <text x="112" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">app / api (O(L))</text>
            <text x="208" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">ops / out</text>
        `,
            'Trie prefix tree'
        ),
    'nc-backtracking': (): string =>
        svgTriad(
            [
                { title: 'Greedy', sub: '1 local choice', color: 'var(--accent-amber)' },
                { title: 'Backtrack', sub: 'Try -> Undo all', color: 'var(--accent-rose)' },
                { title: 'DP', sub: 'Cache subproblems', color: 'var(--accent-mint)' }
            ],
            'Greedy vs Backtracking vs DP'
        ),
    'nc-dp-memo': (): string =>
        svgCompare(
            'TOP-DOWN (Memo)',
            'Recursion + Cache',
            'Only reachable states',
            'BOTTOM-UP (Table)',
            'Iterative DP array',
            'Zero stack overflow',
            'var(--accent-brand)',
            'var(--accent-mint)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
