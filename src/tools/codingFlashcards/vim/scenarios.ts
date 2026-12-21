/** One practice task per Vim card. `solution` is a key sequence that reaches the goal, used by the tests. */
import { Vim, type BufferSpec } from './engine';

export interface Scenario {
    /** Parts inside «…» stay blurred until the answer is revealed. */
    task: string;
    buffers: BufferSpec[];
    done: (vim: Vim) => boolean;
    solution: string;
}

const file = (lines: string[], cursor: [number, number] = [0, 0], name = 'main.js'): BufferSpec => ({
    name,
    lines,
    cursor
});

const at = (vim: Vim, row: number, col: number): boolean => vim.cur.row === row && vim.cur.col === col;
const row = (vim: Vim, index: number): string => vim.lines[index] ?? '';
const saw = (vim: Vim, ...events: string[]): boolean => events.every(event => vim.log.has(event));
const is = (vim: Vim, ...lines: string[]): boolean => vim.text === lines.join('\n');

const NUMBERED = Array.from({ length: 50 }, (_, i) => `const item${i + 1} = ${i + 1};`);
const GREETING = ['function greet(name) {', '    return "Hello " + name;', '}', '', 'greet("Ada");'];
const BLOCKS = ['const a = 1;', 'const b = 2;', '', 'const c = 3;', 'const d = 4;', '', 'const e = 5;'];
const THREE = ['alpha', 'bravo', 'charlie'];

export const SCENARIOS: Record<string, Scenario> = {
    'nv-b1': {
        task: 'Press «i», type hi, then press «Esc» to get back to Normal mode.',
        buffers: [file([''])],
        done: vim => is(vim, 'hi'),
        solution: 'ihi<Esc>'
    },
    'nv-b2': {
        task: 'Delete the word "very" with an operator and a motion.',
        buffers: [file(['this is very good code'], [0, 8])],
        done: vim => is(vim, 'this is good code'),
        solution: 'dw'
    },
    'nv-b3': {
        task: 'Delete the text INSIDE the quotes, then delete the second string INCLUDING its quotes.',
        buffers: [file(['const a = "inner";', 'const b = "around";'], [0, 13])],
        done: vim => is(vim, 'const a = "";', 'const b = ;'),
        solution: 'di"jda"'
    },
    'nv-b4': {
        task: 'Split the window, then move to the other split with «Ctrl+h».',
        buffers: [file(GREETING), file(['export const x = 1;'], [0, 0], 'util.js')],
        done: vim => saw(vim, 'split-v', 'window-move'),
        solution: ' |<C-h>'
    },
    'nv-b5': {
        task: 'Delete the first 3 lines with one command.',
        buffers: [file(['remove 1', 'remove 2', 'remove 3', 'keep'])],
        done: vim => is(vim, 'keep'),
        solution: '3dd'
    },
    'nv-b6': {
        task: 'Open the built-in tutorial.',
        buffers: [file([''])],
        done: vim => saw(vim, 'tutor'),
        solution: ':Tutor<CR>'
    },
    'nv-1': {
        task: 'You are reading code. Enter Insert mode, type x, then return to Normal mode («Esc or jk»).',
        buffers: [file(['let  = 1;'], [0, 4])],
        done: vim => is(vim, 'let x = 1;'),
        solution: 'ixjk'
    },
    'nv-2': {
        task: 'Jump to the start of the line and insert "export " there.',
        buffers: [file(['    const x = 10;'], [0, 10])],
        done: vim => is(vim, '    export const x = 10;'),
        solution: 'Iexport <Esc>'
    },
    'nv-3': {
        task: 'Add the missing semicolon at the end of the line.',
        buffers: [file(['const total = price * 2'], [0, 6])],
        done: vim => is(vim, 'const total = price * 2;'),
        solution: 'A;<Esc>'
    },
    'nv-4': {
        task: 'Open a new line below and write: return x;',
        buffers: [file(['function f(x) {', '}'])],
        done: vim => row(vim, 1).trim() === 'return x;' && vim.lines.length === 3,
        solution: 'oreturn x;<Esc>'
    },
    'nv-5': {
        task: 'Try all three Visual modes: «v», then «V», then «Ctrl+v». Finish with «Esc».',
        buffers: [file(THREE)],
        done: vim => saw(vim, 'visual', 'visual-line', 'visual-block'),
        solution: 'v<Esc>V<Esc><C-v><Esc>'
    },
    'nv-5b': {
        task: 'Put "// " in front of all three lines using a visual block.',
        buffers: [file(THREE)],
        done: vim => is(vim, '// alpha', '// bravo', '// charlie'),
        solution: '<C-v>jjI// <Esc>'
    },
    'nv-5c': {
        task: 'Select "bravo" with «v», leave with «Esc», reselect it with «gv», swap ends with «o», then delete it.',
        buffers: [file(['alpha bravo charlie'], [0, 6])],
        done: vim => saw(vim, 'reselect', 'swap-end') && is(vim, 'alpha  charlie'),
        solution: 've<Esc>gvod'
    },
    'nv-6': {
        task: 'Change the first word to "let", then save and quit.',
        buffers: [file(['var x = 1;'])],
        done: vim => vim.closed && saw(vim, 'saved') && is(vim, 'let x = 1;'),
        solution: 'cwlet<Esc>:wq<CR>'
    },
    'nv-7': {
        task: 'Move the cursor to the X using only «h j k l».',
        buffers: [file(['..........', '..........', '......X...'])],
        done: vim => at(vim, 2, 6),
        solution: 'jjllllll'
    },
    'nv-8': {
        task: 'Jump by words until the cursor is on "target".',
        buffers: [file(['one two three target five'])],
        done: vim => at(vim, 0, 14),
        solution: 'www'
    },
    'nv-9': {
        task: 'Jump to the last letter of "banana".',
        buffers: [file(['apple banana cherry'])],
        done: vim => at(vim, 0, 11),
        solution: 'ee'
    },
    'nv-10': {
        task: 'Go to the first non-blank character, then to column 0.',
        buffers: [file(['        return value;'], [0, 15])],
        done: vim => saw(vim, 'motion:^', 'motion:0') && at(vim, 0, 0),
        solution: '^0'
    },
    'nv-11': {
        task: 'Jump to the end of the line.',
        buffers: [file(['const message = "a fairly long line of text";'])],
        done: vim => at(vim, 0, row(vim, 0).length - 1),
        solution: '$'
    },
    'nv-12': {
        task: 'The cursor is on {. Jump to its matching }.',
        buffers: [file(GREETING, [0, 21])],
        done: vim => at(vim, 2, 0),
        solution: '%'
    },
    'nv-13': {
        task: 'Go to the bottom («G»), the top («gg»), then line 42 («42G»).',
        buffers: [file(NUMBERED)],
        done: vim => saw(vim, 'motion:G', 'motion:g') && vim.cur.row === 41,
        solution: 'Ggg42G'
    },
    'nv-13b': {
        task: 'Jump down two blank lines with «}» and back up one with «{».',
        buffers: [file(BLOCKS)],
        done: vim => saw(vim, 'motion:}', 'motion:{') && vim.cur.row === 2,
        solution: '}}{'
    },
    'nv-13c': {
        task: 'Jump to the bottom («L»), the top («H»), then the middle («M») of the screen.',
        buffers: [file(NUMBERED)],
        done: vim => saw(vim, 'motion:L', 'motion:H', 'motion:M'),
        solution: 'LHM'
    },
    'nv-14': {
        task: 'Scroll half a page down twice, then half a page up.',
        buffers: [file(NUMBERED)],
        done: vim => saw(vim, '<C-d>', '<C-u>') && vim.cur.row === 6,
        solution: '<C-d><C-d><C-u>'
    },
    'nv-15': {
        task: 'Put the cursor line in the center («zz»), at the top («zt»), then at the bottom («zb»).',
        buffers: [file(NUMBERED, [24, 0])],
        done: vim => saw(vim, 'zz', 'zt', 'zb'),
        solution: 'zzztzb'
    },
    'nv-16': {
        task: 'Jump ON the first "x" with «f», then just BEFORE the "z" with «t».',
        buffers: [file(['aaaa x bbbb z cccc'])],
        done: vim => saw(vim, 'motion:f', 'motion:t') && at(vim, 0, 11),
        solution: 'fxtz'
    },
    'nv-16b': {
        task: 'Jump to a comma with «f», and repeat it with «;» until you reach the third comma. Then go back one with «,»',
        buffers: [file(['one, two, three, four'])],
        done: vim => saw(vim, 'motion:;', 'motion:,') && at(vim, 0, 8),
        solution: 'f,;;,'
    },
    'nv-17': {
        task: 'Jump to the bottom with «G», go back with «Ctrl+o», then forward again with «Ctrl+i».',
        buffers: [file(NUMBERED, [4, 0])],
        done: vim => saw(vim, 'jump-back', 'jump-forward') && vim.cur.row === 49,
        solution: 'G<C-o><C-i>'
    },
    'nv-17b': {
        task: 'Fix both typos: remove the extra "l" with «x», and turn "warld" into "world" with «r».',
        buffers: [file(['helllo warld'], [0, 2])],
        done: vim => is(vim, 'hello world'),
        solution: 'xfaro'
    },
    'nv-18': {
        task: 'Delete the junk line, copy the "const" line and paste it, then change the last line to: done',
        buffers: [file(['junk', 'const a = 1;', 'todo'])],
        done: vim => is(vim, 'const a = 1;', 'const a = 1;', 'done'),
        solution: 'ddyypjccdone<Esc>'
    },
    'nv-18b': {
        task: 'Cut everything from the cursor to the end of line 1. On line 2, change it to: 2;',
        buffers: [file(['let a = 1; // junk', 'let b = 999999;'], [0, 10])],
        done: vim => is(vim, 'let a = 1;', 'let b = 2;'),
        solution: 'Dj0f9C2;<Esc>'
    },
    'nv-19': {
        task: 'Delete "big" with «daw» so no double space is left.',
        buffers: [file(['a big red box'], [0, 3])],
        done: vim => is(vim, 'a red box'),
        solution: 'daw'
    },
    'nv-20': {
        task: 'Change the text inside the quotes to: bye',
        buffers: [file(['say("hello world");'])],
        done: vim => is(vim, 'say("bye");'),
        solution: 'ci"bye<Esc>'
    },
    'nv-21': {
        task: 'Replace the whole {...} block, braces included, with: null',
        buffers: [file(['const options = { a: 1, b: 2 };'], [0, 20])],
        done: vim => is(vim, 'const options = null;'),
        solution: 'ca{null<Esc>'
    },
    'nv-22': {
        task: 'Move the first line below the second: delete it, then paste.',
        buffers: [file(['second', 'first'])],
        done: vim => is(vim, 'first', 'second'),
        solution: 'ddp'
    },
    'nv-23': {
        task: 'Delete a line, undo it, then redo it.',
        buffers: [file(THREE)],
        done: vim => saw(vim, 'undo', 'redo') && vim.lines.length === 2,
        solution: 'ddu<C-r>'
    },
    'nv-24': {
        task: 'Add ; to line 1, then repeat it on the other lines with «.»',
        buffers: [file(['a()', 'b()', 'c()'])],
        done: vim => is(vim, 'a();', 'b();', 'c();'),
        solution: 'A;<Esc>j.j.'
    },
    'nv-24b': {
        task: 'Join the two lines, then flip the case of the first letter.',
        buffers: [file(['hello', 'world'])],
        done: vim => is(vim, 'Hello world'),
        solution: 'J0~'
    },
    'nv-24c': {
        task: 'Indent line 2 with «>>», then fix the badly placed line 3 with «==».',
        buffers: [file(['if (ok) {', 'run();', '            stop();', '}'], [1, 0])],
        done: vim => is(vim, 'if (ok) {', '    run();', '    stop();', '}'),
        solution: '>>j=='
    },
    'nv-25': {
        task: 'Comment out all three lines (select them, then «gc»).',
        buffers: [file(['one();', 'two();', 'three();'])],
        done: vim => is(vim, '// one();', '// two();', '// three();'),
        solution: 'Vjjgc'
    },
    'nv-25b': {
        task: 'Search for "return", jump to the next match with «n», then back with «N».',
        buffers: [file(['x', 'return 1;', 'return 2;', 'return 3;'])],
        done: vim => saw(vim, 'search:/', 'motion:n', 'motion:N') && vim.cur.row === 1,
        solution: '/return<CR>nN'
    },
    'nv-26': {
        task: 'With the cursor on "total", jump to the next one with «*», then clear the highlight.',
        buffers: [file(['let total = 0;', 'total += 1;', 'print(total);'], [0, 4])],
        done: vim => saw(vim, 'motion:*') && !vim.highlightSearch && vim.cur.row === 1,
        solution: '*<Esc>'
    },
    'nv-26b': {
        task: 'Rename every "cat" to "dog" in the file, confirming each one.',
        buffers: [file(['cat = 1', 'cat += cat'])],
        done: vim => is(vim, 'dog = 1', 'dog += dog'),
        solution: ':%s/cat/dog/gc<CR>yyy'
    },
    'nv-26c': {
        task: 'Yank line 1 to the system clipboard with «"+y», then paste it with «"+p» (simulated clipboard).',
        buffers: [file(['copy me', 'end'])],
        done: vim => vim.lines.filter(line => line === 'copy me').length === 2 && saw(vim, 'clipboard-paste'),
        solution: '"+yy"+p'
    },
    'nv-26d': {
        task: 'Yank line 1, delete the "old" line WITHOUT losing your yank, then paste.',
        buffers: [file(['keep', 'old'])],
        done: vim => saw(vim, 'black-hole') && is(vim, 'keep', 'keep'),
        solution: 'yyj"_ddp'
    },
    'nv-26e': {
        task: 'Record a macro in a that adds "- " to a line, then replay it on the others.',
        buffers: [file(THREE)],
        done: vim => saw(vim, 'macro') && is(vim, '- alpha', '- bravo', '- charlie'),
        solution: 'qaI- <Esc>jq@a@@'
    },
    'nv-26f': {
        task: 'Set mark a here («ma»), jump to the bottom with «G», then jump back to the mark.',
        buffers: [file(NUMBERED, [6, 6])],
        done: vim => saw(vim, 'motion:G') && at(vim, 6, 6),
        solution: 'maG`a'
    },
    'nv-27': {
        task: 'Open the Which-Key menu, then close it with «Esc».',
        buffers: [file(GREETING)],
        done: vim => saw(vim, 'which-key') && vim.popup === null,
        solution: ' <Esc>'
    },
    'nv-28': {
        task: 'Find the file util.js with «<Space>ff», then search the text "greet" with «<Space>sg» and pick a hit.',
        buffers: [file(GREETING), file(['export const x = 1;'], [0, 0], 'util.js')],
        done: vim => saw(vim, 'picked-file', 'grep-hit'),
        solution: ' ffutil<CR> sggreet<CR>'
    },
    'nv-29': {
        task: 'Open the file explorer, then close it again.',
        buffers: [file(GREETING)],
        done: vim => saw(vim, 'explorer') && !vim.explorer,
        solution: ' e e'
    },
    'nv-30': {
        task: 'Switch to the next buffer with «Shift+l», back with «Shift+h», then close the buffer.',
        buffers: [file(GREETING), file(['export const x = 1;'], [0, 0], 'util.js')],
        done: vim => saw(vim, 'buffer-cycle', 'buffer-close') && vim.buffers.length === 1,
        solution: 'LH bd'
    },
    'nv-31': {
        task: 'Split vertically, split horizontally, then move between splits with «Ctrl+h».',
        buffers: [file(GREETING)],
        done: vim => saw(vim, 'split-v', 'split-h', 'window-move'),
        solution: ' | -<C-h>'
    },
    'nv-31b': {
        task: 'Move the "first" line to the top with «Alt+k».',
        buffers: [file(['second', 'third', 'first'], [2, 0])],
        done: vim => is(vim, 'first', 'second', 'third'),
        solution: '<A-k><A-k>'
    },
    'nv-32': {
        task: 'On the call to greet: see its hover docs («K»), list references («gr»), then go to the definition («gd»).',
        buffers: [file(GREETING, [4, 0])],
        done: vim => saw(vim, 'hover', 'references', 'definition'),
        solution: 'Kgrgd'
    },
    'nv-33': {
        task: 'Rename "tmp" to "sum" with «<Space>cr», apply a code action («<Space>ca»), then format the file («<Space>cf»).',
        buffers: [file(['function add(a, b) {', 'const tmp = a + b;', 'return tmp;', '}'], [1, 6])],
        done: vim => saw(vim, 'rename', 'code-action', 'format') && row(vim, 2) === '    return sum;',
        solution: ' crsum<CR> ca<CR> cf'
    },
    'nv-33b': {
        task: 'Jump to the next error with «]d», back with «[d», then open the list with «<Space>xx».',
        buffers: [{ name: 'main.js', lines: BLOCKS, cursor: [2, 0], diagnostics: [1, 4] }],
        done: vim => saw(vim, 'diagnostic', 'diagnostics-list'),
        solution: ']d[d xx'
    },
    'nv-34': {
        task: 'Open LazyGit, close it, then open and close the floating terminal with «Ctrl+/».',
        buffers: [file(GREETING)],
        done: vim => saw(vim, 'lazygit', 'terminal', 'terminal-closed') && !vim.terminal,
        solution: ' gg<Esc><C-/><C-/>'
    }
};

/** For a card with no task of its own. */
export const FREE_PLAY: Scenario = {
    task: 'Free play: try anything here.',
    buffers: [file(GREETING)],
    done: () => false,
    solution: ''
};

export const isSolved = (vim: Vim, scenario: Scenario): boolean => vim.mode === 'normal' && scenario.done(vim);
