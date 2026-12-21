/** One practice task per Vim card. `solution` is a key sequence that reaches the goal, used by the tests. */
import { Vim, type BufferSpec } from './engine';

export interface Scenario {
    /** Parts inside «…» stay blurred until the answer is revealed. */
    task: string;
    buffers: BufferSpec[];
    done: (vim: Vim) => boolean;
    solution: string;
    /** Shows the keystroke count; the par is the length of the solution. */
    challenge?: boolean;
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
const DEBUG = [
    'function total(items) {',
    ...['start', 'items', 'sum', 'loop', 'done', 'end'].flatMap(step => [
        `    console.log("${step}");`,
        `    ${step}();`
    ]),
    '}'
];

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
        task: 'You are reading code. Enter Insert mode, type x, then return to Normal mode («Esc»).',
        buffers: [file(['let  = 1;'], [0, 4])],
        done: vim => is(vim, 'let x = 1;'),
        solution: 'ix<Esc>'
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
        task: 'Change the first word to "let", then save without quitting.',
        buffers: [file(['var x = 1;'], [0, 0])],
        done: vim => !vim.closed && saw(vim, 'saved') && is(vim, 'let x = 1;'),
        solution: 'cwlet<Esc>:w<CR>'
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
        task: 'Delete the junk line.',
        buffers: [file(['keep', 'junk', 'keep too'], [1, 0])],
        done: vim => is(vim, 'keep', 'keep too'),
        solution: 'dd'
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
        task: 'Find and open the file util.js («<Space>ff»).',
        buffers: [file(GREETING), file(['export const x = 1;'], [0, 0], 'util.js')],
        done: vim => saw(vim, 'picked-file') && vim.buffer.name === 'util.js',
        solution: ' ffutil<CR>'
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
        task: 'From the call to greet, go to where it is defined («gd»).',
        buffers: [file(GREETING, [4, 0])],
        done: vim => saw(vim, 'definition'),
        solution: 'gd'
    },
    'nv-33': {
        task: 'Line 2 has an error. Apply a code action to it («<Space>ca»).',
        buffers: [{ name: 'main.js', lines: BLOCKS, cursor: [1, 0], diagnostics: [1] }],
        done: vim => saw(vim, 'code-action'),
        solution: ' ca<CR>'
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
    },
    'nv-6b': {
        task: 'Add the semicolon, then save and quit in one command («:wq» or «ZZ»).',
        buffers: [file(['done()'], [0, 0])],
        done: vim => vim.closed && saw(vim, 'saved') && is(vim, 'done();'),
        solution: 'A;<Esc>ZZ'
    },
    'nv-6c': {
        task: 'Delete a line, then change your mind: quit WITHOUT saving.',
        buffers: [file(['precious', 'data'], [0, 0])],
        done: vim => vim.closed && saw(vim, 'force-quit'),
        solution: 'dd:q!<CR>'
    },
    'nv-18c': {
        task: 'Duplicate the line.',
        buffers: [file(['const a = 1;'], [0, 0])],
        done: vim => is(vim, 'const a = 1;', 'const a = 1;'),
        solution: 'yyp'
    },
    'nv-18d': {
        task: 'Rewrite line 2 as: return 1;',
        buffers: [file(['function f() {', '    return wrong;', '}'], [1, 8])],
        done: vim => row(vim, 1) === '    return 1;',
        solution: 'ccreturn 1;<Esc>'
    },
    'nv-28b': {
        task: 'Search the whole project for "greet" («<Space>sg») and open a hit.',
        buffers: [file(['// start'], [0, 0], 'index.js'), file(GREETING)],
        done: vim => saw(vim, 'grep-hit'),
        solution: ' sggreet<CR>'
    },
    'nv-32b': {
        task: 'List every reference to greet («gr»).',
        buffers: [file(GREETING, [4, 0])],
        done: vim => saw(vim, 'references'),
        solution: 'gr'
    },
    'nv-32c': {
        task: 'Read the hover docs for greet («K»).',
        buffers: [file(GREETING, [4, 0])],
        done: vim => saw(vim, 'hover'),
        solution: 'K'
    },
    'nv-33c': {
        task: 'Rename "tmp" to "sum" everywhere («<Space>cr»).',
        buffers: [file(['function add(a, b) {', 'const tmp = a + b;', 'return tmp;', '}'], [1, 6])],
        done: vim => saw(vim, 'rename') && row(vim, 2) === 'return sum;',
        solution: ' crsum<CR>'
    },
    'nv-33d': {
        task: 'Fix the indentation of the whole file («<Space>cf»).',
        buffers: [file(['function add(a, b) {', 'const tmp = a + b;', 'return tmp;', '}'], [0, 0])],
        done: vim => saw(vim, 'format') && row(vim, 2) === '    return tmp;',
        solution: ' cf'
    },
    'nv-n1': {
        task: 'Change the word under the cursor to: color',
        buffers: [file(['const colour = 1;'], [0, 9])],
        done: vim => is(vim, 'const color = 1;'),
        solution: 'ciwcolor<Esc>'
    },
    'nv-n2': {
        task: 'Copy the word "total" and paste it before the ; on line 2.',
        buffers: [file(['let total = 0;', 'return ;'], [0, 6])],
        done: vim => row(vim, 1) === 'return total;',
        solution: 'yiwj$P'
    },
    'nv-n3': {
        task: 'Copy the path inside the quotes and paste it into the empty quotes.',
        buffers: [file(['import x from "./helpers";', 'const path = "";'], [0, 0])],
        done: vim => row(vim, 1) === 'const path = "./helpers";',
        solution: 'yi"j0f"p'
    },
    'nv-n4': {
        task: 'Empty the parentheses: delete all the arguments («dt)»).',
        buffers: [file(['log(first, second, third);'], [0, 4])],
        done: vim => is(vim, 'log();'),
        solution: 'dt)'
    },
    'nv-n5': {
        task: 'Replace "oldX," with: x,',
        buffers: [file(['move(oldX, y);'], [0, 5])],
        done: vim => is(vim, 'move(x, y);'),
        solution: 'cf,x,<Esc>'
    },
    'nv-n6': {
        task: 'Rename every "id" to "key", one match at a time, without typing "key" three times.',
        buffers: [file(['id = 1;', 'print(id);', 'return id;'], [0, 0])],
        done: vim => saw(vim, 'gn') && is(vim, 'key = 1;', 'print(key);', 'return key;'),
        solution: '*cgnkey<Esc>..'
    },
    'nv-n7': {
        task: 'Copy "keep", delete the "junk" line, then paste "keep" above "end".',
        buffers: [file(['keep', 'junk', 'end'], [0, 0])],
        done: vim => saw(vim, 'paste:0') && is(vim, 'keep', 'keep', 'end'),
        solution: 'yyjdd"0P'
    },
    'nv-n8': {
        task: 'Delete the old block together with the blank line after it.',
        buffers: [file(['a();', '', 'old1();', 'old2();', '', 'b();'], [2, 0])],
        done: vim => is(vim, 'a();', '', 'b();'),
        solution: 'dap'
    },
    'nv-n9': {
        task: 'Change the heading text to: New',
        buffers: [file(['<h1>Old title</h1>'], [0, 0])],
        done: vim => is(vim, '<h1>New</h1>'),
        solution: 'citNew<Esc>'
    },
    'nv-n10': {
        task: 'Delete the second list item, tags and all.',
        buffers: [file(['<ul>', '  <li>keep</li>', '  <li>remove</li>', '</ul>'], [2, 8])],
        done: vim => !vim.text.includes('remove') && vim.text.includes('<li>keep</li>') && vim.text.includes('</ul>'),
        solution: 'dat'
    },
    'nv-n11': {
        task: 'Jump straight to "charlie" with Flash («s», type "ch", then the label or «Enter»).',
        buffers: [file(['const alpha = 1;', 'const bravo = 2;', 'const charlie = 3;'], [0, 0])],
        done: vim => saw(vim, 'flash') && at(vim, 2, 6),
        solution: 'sch<CR>'
    },
    'nv-n12': {
        task: 'Remove every console line with one command.',
        buffers: [file(['run();', 'console.log(a);', 'stop();', 'console.log(b);'], [0, 0])],
        done: vim => saw(vim, 'global') && is(vim, 'run();', 'stop();'),
        solution: ':g/console/d<CR>'
    },
    'nv-n13': {
        task: 'Add a comma to the end of every line with one command.',
        buffers: [file(['one', 'two', 'three'], [0, 0])],
        done: vim => saw(vim, 'normal-command') && is(vim, 'one,', 'two,', 'three,'),
        solution: ':%norm A,<CR>'
    },
    'nv-n14': {
        task: 'Change "var" to "let" on the first three lines only.',
        buffers: [file(['var a = 1;', 'var b = 2;', 'var c = 3;', 'var keep = 4;'], [0, 0])],
        done: vim => is(vim, 'let a = 1;', 'let b = 2;', 'let c = 3;', 'var keep = 4;'),
        solution: 'Vjj:s/var/let/<CR>'
    },
    'nv-n15': {
        task: 'List every TODO in the project and step to the third one.',
        buffers: [file(['// TODO: one', 'run();', '// TODO: two']), file(['// TODO: three'], [0, 0], 'util.js')],
        done: vim => saw(vim, 'vimgrep', 'quickfix-step') && vim.buffer.name === 'util.js',
        solution: ':vimgrep /TODO/<CR>:cnext<CR>:cnext<CR>'
    },
    'nv-c1': {
        task: 'Rename userName to user everywhere.',
        buffers: [file(['const userName = getUser();', 'console.log(userName);', 'return userName;'], [0, 6])],
        done: vim => is(vim, 'const user = getUser();', 'console.log(user);', 'return user;'),
        solution: '*cgnuser<Esc>..',
        challenge: true
    },
    'nv-c2': {
        task: 'End all four lines with a semicolon.',
        buffers: [file(['const a = 1', 'const b = 2', 'const c = 3', 'const d = 4'], [0, 0])],
        done: vim => is(vim, 'const a = 1;', 'const b = 2;', 'const c = 3;', 'const d = 4;'),
        solution: 'A;<Esc>j.j.j.',
        challenge: true
    },
    'nv-c3': {
        task: 'Remove every debug log.',
        buffers: [file(DEBUG)],
        done: vim => vim.text === DEBUG.filter(line => !line.includes('console')).join('\n'),
        solution: ':g/console/d<CR>',
        challenge: true
    },
    'nv-c4': {
        task: 'Make it setColor("green"); with only one argument.',
        buffers: [file(['setColor("red", "blue");'], [0, 0])],
        done: vim => is(vim, 'setColor("green");'),
        solution: 'ci"green<Esc>f,dt)',
        challenge: true
    },
    'nv-c5': {
        task: 'Make the link point to "/" and read: Start',
        buffers: [file(['<nav>', '  <a href="/old">Home</a>', '</nav>'], [0, 0])],
        done: vim => row(vim, 1) === '  <a href="/">Start</a>',
        solution: 'jci"/<Esc>citStart<Esc>',
        challenge: true
    },
    'nv-c6': {
        task: 'Put double quotes around every item, keeping the commas outside.',
        buffers: [file(['items = [', '  apple,', '  banana,', '  cherry,', ']'], [0, 0])],
        done: vim => is(vim, 'items = [', '  "apple",', '  "banana",', '  "cherry",', ']'),
        solution: 'jqaI"<Esc>$i"<Esc>jq2@a',
        challenge: true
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
