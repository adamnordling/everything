import type { FlashcardDeck } from '../types';

export const ALGOS_NEETCODE_DECK: FlashcardDeck = {
    id: 'cs-algo-ds',
    category: 'cs',
    categoryLabel: 'CS Under-the-Hood',
    title: 'Data Structures, Algos & NeetCode',
    subtitle: 'Big-O trade-offs & instant pattern recognition for coding interviews',
    cards: [
        {
            id: 'nc-1',
            topic: 'Complexity',
            prompt: 'Hash Map vs Balanced BST (e.g. Red-Black / B-Tree) lookup & ordering',
            answer: 'Hash Map: O(1) avg / O(n) collision worst-case, UNORDERED. Balanced BST: O(log n) guaranteed, keeps keys SORTED for range queries.',
            visual: { type: 'diagram', diagram: 'big-o-hash' }
        },
        {
            id: 'nc-2',
            topic: 'Complexity',
            prompt: 'Array (Dynamic Vector) vs Linked List: random access, append & middle insert',
            answer: 'Dynamic Array: O(1) index, O(1) amortized push, O(n) middle insert (cache-friendly). Linked List: O(n) index, O(1) insert ONLY if you already hold the node pointer.',
            visual: { type: 'diagram', diagram: 'cache-locality' }
        },
        {
            id: 'nc-3',
            topic: 'Complexity',
            prompt: 'Merge Sort vs Quick Sort vs Timsort (Python/JS)',
            answer: 'Merge Sort: stable O(n log n) worst-case, O(n) space. Quick Sort: O(n log n) avg, O(n^2) worst, O(log n) space. Timsort: hybrid Merge+Insertion, O(n) on nearly-sorted real data.',
            visual: { type: 'diagram', diagram: 'big-o-sort' }
        },
        {
            id: 'nc-4',
            topic: 'Structures',
            prompt: 'Stack vs Queue vs Deque (Double-Ended Queue)',
            answer: 'Stack = LIFO (DFS, undo, valid parens). Queue = FIFO (BFS, task scheduling). Deque = O(1) push/pop at BOTH ends (sliding window max).',
            visual: { type: 'diagram', diagram: 'stack-queue' }
        },
        {
            id: 'nc-5',
            topic: 'Pattern',
            prompt: 'When do you reach for **Two Pointers** (`left`, `right`)?',
            answer: 'Sorted array pair targets, palindrome checks, partitioning (`Dutch flag`), or container-with-most-water—collapsing O(n^2) nested loops into O(n) time, O(1) space.',
            visual: { type: 'diagram', diagram: 'nc-two-pointers' }
        },
        {
            id: 'nc-6',
            topic: 'Pattern',
            prompt: 'When do you reach for **Sliding Window** (fixed or shrinking)?',
            answer: 'Contiguous subarray or substring problems ("longest substring without repeats", "min window substring")—expand `right`, shrink `left` while invariant is violated in O(n).',
            visual: { type: 'diagram', diagram: 'nc-sliding-window' }
        },
        {
            id: 'nc-7',
            topic: 'Pattern',
            prompt: 'When do you use a **Monotonic Stack**?',
            answer: 'Finding the "Next Greater / Smaller Element", Daily Temperatures, or Largest Rectangle in Histogram in O(n)—pop stack elements while the new element breaks monotonic order.',
            visual: { type: 'diagram', diagram: 'nc-monotonic-stack' }
        },
        {
            id: 'nc-8',
            topic: 'Pattern',
            prompt: "What problems do **Fast & Slow Pointers** (Floyd's Tortoise & Hare) solve in O(1) space?",
            answer: 'Detecting linked-list cycles, finding the cycle entry node, finding the middle of a list in 1 pass, and detecting duplicate numbers in `1..n` arrays.',
            visual: { type: 'diagram', diagram: 'nc-fast-slow' }
        },
        {
            id: 'nc-9',
            topic: 'Pattern',
            prompt: 'Beyond sorted arrays: what is **Binary Search on Answer Space**?',
            answer: 'When you need the "minimum capacity / speed / days" that satisfies a monotonic `canFinish(x)` predicate (e.g., Koko Eating Bananas). Binary search `[low..high]` in O(n log Range).',
            visual: { type: 'diagram', diagram: 'nc-binary-ans' }
        },
        {
            id: 'nc-10',
            topic: 'Pattern',
            prompt: 'When do **Prefix Sums + HashMap** unlock O(n) solutions?',
            answer: 'Counting subarrays equal to `k` (with negative numbers where Sliding Window fails!) or 2D range sum queries: check if `(currentSum - k)` appeared earlier in the map.',
            visual: { type: 'diagram', diagram: 'nc-prefix-sum' }
        },
        {
            id: 'nc-11',
            topic: 'Pattern',
            prompt: 'Heap / Priority Queue: why use a Min-Heap of size `K` for "Top K Largest"?',
            answer: 'Maintaining a Min-Heap of size `K` keeps time at O(n log K) and space at O(K) instead of sorting the entire array in O(n log n). (Two-Heaps gives O(log n) running median.)',
            visual: { type: 'diagram', diagram: 'nc-heap-topk' }
        },
        {
            id: 'nc-12',
            topic: 'Graphs',
            prompt: 'BFS vs DFS: shortest path, memory trade-off & recursion risk',
            answer: 'BFS (Queue) guarantees shortest path in unweighted graphs; uses O(width) memory. DFS (Stack/Recursion) uses O(depth) memory; watch for stack overflow on deep graphs.',
            visual: { type: 'diagram', diagram: 'bfs-dfs' }
        },
        {
            id: 'nc-13',
            topic: 'Graphs',
            prompt: 'Dijkstra vs Bellman-Ford vs BFS for shortest paths',
            answer: 'BFS: unweighted edges O(V+E). Dijkstra (Min-Heap): non-negative weights O((V+E) log V). Bellman-Ford: handles negative edges & detects negative cycles in O(V*E).',
            visual: { type: 'diagram', diagram: 'nc-dijkstra' }
        },
        {
            id: 'nc-14',
            topic: 'Graphs',
            prompt: "What is **Topological Sort (Kahn's Algorithm)** and how does it detect cycles?",
            answer: 'Orders a DAG (dependencies, build order, course schedule) using a Queue of `in_degree == 0` nodes. If visited count < total nodes at the end, a dependency cycle exists.',
            visual: { type: 'diagram', diagram: 'nc-topo-sort' }
        },
        {
            id: 'nc-15',
            topic: 'Graphs',
            prompt: 'When should you use **Union-Find (Disjoint Set Union)** instead of DFS?',
            answer: "Dynamic edge additions, counting connected components, Kruskal's MST, or cycle detection in undirected graphs. Path Compression + Union by Rank runs in ~O(1) amortized (`alpha(n)`).",
            visual: { type: 'diagram', diagram: 'nc-union-find' }
        },
        {
            id: 'nc-16',
            topic: 'Trees',
            prompt: 'When is a **Trie (Prefix Tree)** better than a HashSet of strings?',
            answer: 'Autocomplete, prefix matching (`startsWith`), IP longest-prefix routing, and word-search grids—O(L) lookup on word length `L` without hashing the entire string or scanning all keys.',
            visual: { type: 'diagram', diagram: 'nc-trie' }
        },
        {
            id: 'nc-17',
            topic: 'Trees',
            prompt: 'DFS Tree Traversals: Pre-order vs In-order vs Post-order uses',
            answer: 'Pre-order (Root-L-R): serialize/clone tree. In-order (L-Root-R): yields sorted values in a BST. Post-order (L-R-Root): bottom-up height/delete/DP.',
            visual: { type: 'diagram', diagram: 'bfs-dfs' }
        },
        {
            id: 'nc-18',
            topic: 'DP',
            prompt: 'Greedy vs Backtracking vs Dynamic Programming (DP): how to tell them apart',
            answer: 'Greedy makes 1 irreversible local best choice. Backtracking explores ALL combinations/permutations (`choose -> explore -> unchoose`). DP caches overlapping subproblems when optimal substructure holds.',
            visual: { type: 'diagram', diagram: 'nc-backtracking' }
        },
        {
            id: 'nc-19',
            topic: 'DP',
            prompt: 'Top-Down Memoization vs Bottom-Up Tabulation in Dynamic Programming',
            answer: 'Top-Down = recursion + hashmap/array cache (only computes reachable states). Bottom-Up = iterative table fill from base cases (avoids recursion limit & often optimizes space from O(n^2) to O(n)).',
            visual: { type: 'diagram', diagram: 'nc-dp-memo' }
        },
        {
            id: 'nc-20',
            topic: 'Design',
            prompt: 'How do you implement an **LRU Cache** with O(1) `get` and `put`?',
            answer: 'Combine a HashMap (key -> node pointer for O(1) lookup) with a Doubly Linked List (O(1) move-to-front on access and O(1) evict-tail when capacity is full).',
            visual: { type: 'diagram', diagram: 'big-o-hash' }
        },
        {
            id: 'nc-21',
            topic: 'Pattern',
            prompt: 'How do you merge or detect overlaps in **Interval Problems**?',
            answer: 'Sort intervals by `start` time first in O(n log n), then sweep linearly comparing `curr.start <= prev.end` (merge by taking `max(prev.end, curr.end)`).',
            visual: { type: 'diagram', diagram: 'nc-two-pointers' }
        },
        {
            id: 'nc-22',
            topic: 'Bitwise',
            prompt: 'Classic Bitwise tricks: check power of 2, find single non-duplicate, clear lowest set bit',
            answer: 'Power of 2: `(n & (n - 1)) === 0` (clears lowest set bit). Single unique element: XOR all elements (`x ^ x = 0`, `x ^ 0 = x`).',
            visual: { type: 'diagram', diagram: 'big-o-binary' }
        }
    ]
};
