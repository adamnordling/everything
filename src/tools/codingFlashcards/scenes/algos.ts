import { art, cols, type Scene } from './kit';

export const ALGO_SCENES: Record<string, Scene> = {
    'nc-1': art(
        'hash map: key → bucket\n[ ][‹42›][ ][7][ ][19]     get(42): one jump',
        'all keys collide\n[7→19→‹42›]                 walk the chain: O(n)',
        'balanced tree\n        19\n      /    \\\n     7      ‹42›         get(42): O(log n)',
        'range 7..30?\ntree: walk in order ‹7, 19›\nmap:  must look at ‹every key›'
    ),
    'nc-2': art(
        'array: one block\n[4][8][‹15›][16][23]      a[2] is instant',
        'insert 9 at index 1\n[4][‹9›][8→][15→][16→][23→]   everything shifts',
        'linked list\n4 → 8 → 15 → 16 → 23      index 2: walk there',
        'insert with node in hand\n4 → ‹9› → 8 → 15          two pointers change'
    ),
    'nc-3': cols(
        'Sort|Average|Worst|Note',
        'Merge | n log n | n log n | ‹stable›, O(n) space',
        'Quick | n log n | ‹n²› | in place',
        'Timsort | n log n | n log n | ‹O(n)› if nearly sorted'
    ),
    'nc-4': art(
        'push 1, 2, 3',
        'Stack (LIFO)\n[1][2][‹3›] ⇄      pop gives ‹3›',
        'Queue (FIFO)\n⇠ [‹1›][2][3] ⇠    take gives ‹1›',
        'Deque\n⇄ [1][2][3] ⇄      both ends, O(1)'
    ),
    'nc-5': art(
        'target 14, sorted\n[1] 3  5  8  11 [15]\n‹L›             ‹R›     16 > 14 → R left',
        '[1] 3  5  8 [11] 15\n‹L›          ‹R›        12 < 14 → L right',
        ' 1 [3] 5  8 [11] 15\n    ‹L›      ‹R›        3 + 11 = ‹14› ✔'
    ),
    'nc-6': art(
        'longest substring without repeats\n‹[a]› b c a d        best 1',
        '‹[a b c]› a d        best ‹3›',
        '‹[a b c a]› d        a repeats: shrink left',
        ' a ‹[b c a]› d       window valid again',
        ' a ‹[b c a d]›       best ‹4›, one pass'
    ),
    'nc-7': art(
        'next warmer day:  73 74 71 72 76\nstack: ‹73›',
        '74 > 73 → 73 waits 1 day\nstack: ‹74›',
        'stack: 74 ‹71›       (decreasing)',
        '72 > 71 → 71 waits 1\nstack: 74 ‹72›',
        '76 pops 72 and 74 → answered\nstack: ‹76›        each item popped once: O(n)'
    ),
    'nc-8': art(
        '1 → 2 → 3 → 4 → 5\n        ↑_______|\n‹S F› start at 1',
        'slow ‹2›   fast ‹3›',
        'slow ‹3›   fast ‹5›',
        'slow ‹4›   fast ‹4›    they meet: ‹cycle›',
        'reset one to start, step both by 1\nthey meet at ‹3›: the entry'
    ),
    'nc-9': art(
        'bananas in 8 h. which speed?\nspeeds 1 ......... 11\ncan:   ✖ ✖ ✖ ✔ ✔ ✔ ✔   monotonic',
        'low=1 high=11  mid=‹6›  ✔ → high=6',
        'low=1 high=6   mid=‹3›  ✖ → low=4',
        'low=4 high=6   mid=‹5›  ✔ → high=5',
        'low=4 high=5   mid=‹4›  ✔ → answer ‹4›'
    ),
    'nc-10': art(
        'count subarrays with sum 3\narr  1  2 -1  1  3\nseen {0:1}',
        'sum ‹1›   need 1-3=-2: none',
        'sum ‹3›   need ‹0›: seen once → count 1',
        'sum ‹2›   need -1: none',
        'sum ‹3›   need ‹0› → count 2',
        'sum ‹6›   need ‹3›: seen twice → count ‹4›'
    ),
    'nc-11': art(
        'top 3 of 5 1 9 3 7     min-heap, size 3',
        'heap ‹1› 5 9',
        '3 > 1: drop 1, add 3 → heap ‹3› 5 9',
        '7 > 3: drop 3, add 7 → heap ‹5› 7 9',
        'top 3 = ‹5 7 9›, smallest of them on top'
    ),
    'nc-12': art(
        '      A\n    /   \\\n   B     C\n  / \\     \\\n D   E     F',
        'BFS (queue), level by level\n      ‹A›\n    /   \\\n   B     C\n  / \\     \\\n D   E     F',
        'BFS\n      A\n    /   \\\n   ‹B›     ‹C›      shortest path first\n  / \\     \\\n D   E     F',
        'DFS (stack), one branch to the bottom\n      ‹A›\n    /   \\\n   ‹B›     C\n  / \\     \\\n ‹D›   E     F',
        'BFS order: A B C D E F   memory = width\nDFS order: A B D E C F   memory = depth'
    ),
    'nc-13': cols(
        'Edges|Use|Cost',
        'all weight 1 | ‹BFS› | V + E',
        'weights ≥ 0 | ‹Dijkstra› + min heap | (V+E) log V',
        'some negative | ‹Bellman-Ford› | V × E',
        'negative cycle | Bellman-Ford ‹detects› it | no answer'
    ),
    'nc-14': art(
        'shirt → tie → jacket\npants → belt → jacket\n\nin-degree 0: ‹shirt, pants›',
        'order: shirt\nnow free: ‹tie›',
        'order: shirt pants\nnow free: ‹belt›',
        'order: shirt pants tie belt ‹jacket›',
        'add jacket → shirt:\nnothing has in-degree 0 → ‹cycle›'
    ),
    'nc-15': art(
        '1   2   3   4   5     each its own set',
        'union(1,2) union(3,4)\n‹1-2›   ‹3-4›   5        3 components',
        'union(2,4)\n‹1-2-3-4›   5            2 components',
        'edge 1-3: same root already → ‹cycle›'
    ),
    'nc-16': art(
        'words: car, cart, cat\n\nroot─c─a─r•─t•\n        └─t•',
        'startsWith("ca")\nroot─‹c─a›─…      2 steps, whole subtree matches',
        'HashSet:\nmust test ‹every word› for the prefix'
    ),
    'nc-17': art(
        '      4\n    /   \\\n   2     6\n  / \\\n 1   3',
        '‹Pre-order› (root first): 4 2 1 3 6\n→ copy / serialize the tree',
        '‹In-order›  (left root right): 1 2 3 4 6\n→ sorted, for a BST',
        '‹Post-order› (children first): 1 3 2 6 4\n→ heights, deleting, DP'
    ),
    'nc-18': art(
        'coins 1, 3, 4   make 6',
        '‹Greedy›: take 4, then 1, 1  → 3 coins ✖',
        '‹Backtracking›: try every combination\n4+1+1, 3+3, 3+1+1+1 …  correct but slow',
        '‹DP›: best(n) = 1 + min best(n - coin)\nbest(6) = 1 + best(3) = ‹2› ✔'
    ),
    'nc-19': art(
        'Top-down: fib(5)\nfib5 → fib4 → fib3 → fib2 → fib1',
        'on the way back, ‹cache› each value\nfib3 asked again → from cache',
        'Bottom-up:\n[0][1][ ][ ][ ][ ]',
        '[0][1][‹1›][‹2›][‹3›][‹5›]   a loop, no recursion',
        'only two needed: a, b = b, a+b   ‹O(1) space›'
    ),
    'nc-20': art(
        'cap 3. map: key → node\nhead ⇄ C ⇄ B ⇄ A ⇄ tail',
        'get(A): move to front\nhead ⇄ ‹A› ⇄ C ⇄ B ⇄ tail',
        'put(D): full\nhead ⇄ ‹D› ⇄ A ⇄ C ⇄ ‹~B› evicted',
        'lookup O(1) by map, move O(1) by links'
    ),
    'nc-21': art(
        '[8,10] [1,3] [2,6] [15,18]',
        'sorted by start\n[1,3] [2,6] [8,10] [15,18]',
        '2 <= 3 → merge: ‹[1,6]›',
        '8 > 6 → new interval',
        'result ‹[1,6] [8,10] [15,18]›'
    ),
    'nc-22': art(
        'power of two?\n n   = 01000\n n-1 = 00111\n n & (n-1) = ‹00000› → yes',
        'clear lowest set bit\n n   = 10110\n n-1 = 10101\n &   = ‹10100›',
        'single number in 4 1 4 2 2\nXOR all: pairs cancel → ‹1›'
    )
};
