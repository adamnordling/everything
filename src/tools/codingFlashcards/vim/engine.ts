/**
 * A small Vim with mock LazyVim features. Keys go in one at a time in Vim notation ('d', '<Esc>', '<C-v>').
 * Each command is read by a generator, so one that needs more keys just waits for them.
 */

export interface Pos {
    row: number;
    col: number;
}

export type Mode = 'normal' | 'insert' | 'replace' | 'visual' | 'visual-line' | 'visual-block' | 'command';
type VisualMode = 'visual' | 'visual-line' | 'visual-block';

export interface BufferSpec {
    name: string;
    lines: string[];
    cursor?: [number, number];
    /** Rows that carry a mock LSP diagnostic. */
    diagnostics?: number[];
}

export interface Buffer {
    name: string;
    lines: string[];
    cur: Pos;
    saved: string;
    undo: Snapshot[];
    redo: Snapshot[];
    marks: Map<string, Pos>;
    diagnostics: number[];
}

interface Snapshot {
    lines: string[];
    cur: Pos;
}

interface Register {
    text: string;
    type: 'char' | 'line' | 'block';
}

/** Half open offsets for 'char', whole rows for 'line', inclusive columns for 'block'. */
type Range =
    | { type: 'char'; a: number; b: number }
    | { type: 'line'; r1: number; r2: number }
    | { type: 'block'; r1: number; r2: number; c1: number; c2: number };

interface Motion {
    to: Pos;
    kind: 'excl' | 'incl' | 'line';
    jump?: boolean;
}

export interface Popup {
    title: string;
    lines: string[];
    selected?: number;
}

type Step<T> = Generator<undefined, T, string>;

export const VIEW_HEIGHT = 12;
const INDENT = '    ';
const PAIRS: Record<string, [string, string]> = {
    '(': ['(', ')'],
    ')': ['(', ')'],
    b: ['(', ')'],
    '{': ['{', '}'],
    '}': ['{', '}'],
    B: ['{', '}'],
    '[': ['[', ']'],
    ']': ['[', ']'],
    '<': ['<', '>'],
    '>': ['<', '>']
};
const ARROWS: Record<string, string> = { '<Left>': 'h', '<Right>': 'l', '<Up>': 'k', '<Down>': 'j' };

const WHICH_KEY = [
    'f f   Find files',
    's g   Grep',
    'e     File explorer',
    'b d   Close buffer',
    '|     Split right',
    '-     Split below',
    'c a   Code action',
    'c r   Rename symbol',
    'c f   Format file',
    'g g   LazyGit',
    'x x   Diagnostics',
    'q q   Quit all'
];

const TUTOR = [
    '=  Welcome to the Vim tutor  =',
    '',
    'Move with h j k l.',
    'Delete a character with x.',
    'Insert with i, leave with Esc.',
    'Delete a word with dw.',
    'Save and quit with :wq'
];

export const parseKeys = (keys: string): string[] =>
    keys.match(/<(?:Esc|CR|BS|Del|Tab|Space|Left|Right|Up|Down|C-.|A-.)>|[\s\S]/g) ?? [];

const charClass = (ch: string | undefined, big: boolean): number => {
    if (ch === undefined || /\s/.test(ch)) return 0;
    return big || /[\p{L}\p{N}_]/u.test(ch) ? 1 : 2;
};
const indentOf = (line: string): string => /^\s*/.exec(line)?.[0] ?? '';
const firstNonBlank = (line: string): number => Math.min(indentOf(line).length, Math.max(0, line.length - 1));
const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toRegex(pattern: string): RegExp {
    // Smartcase, as LazyVim sets it
    const flags = /[A-Z]/.test(pattern) ? 'gm' : 'gim';
    try {
        return new RegExp(pattern.replace(/\\[<>]/g, '\\b'), flags);
    } catch {
        return new RegExp(escapeRegex(pattern), flags);
    }
}

export class Vim {
    mode: Mode = 'normal';
    buffers: Buffer[];
    windows: number[] = [0];
    activeWindow = 0;
    splitDirection: 'v' | 'h' = 'v';
    top = 0;
    anchor: Pos = { row: 0, col: 0 };
    commandLine = '';
    message = '';
    pending = '';
    search = '';
    highlightSearch = false;
    popup: Popup | null = null;
    /** Jump labels on screen, keyed by 'row:col'. */
    flash = new Map<string, string>();
    explorer = false;
    terminal = false;
    closed = false;
    recording = '';
    readonly registers = new Map<string, Register>();
    /** Things that have happened, for the card goals. */
    readonly log = new Set<string>();

    private searchDirection = 1;
    private lastFind: { key: string; ch: string } | null = null;
    private lastChange: string[] = [];
    private lastMacro = '';
    private lastVisual: { mode: VisualMode; anchor: Pos; cur: Pos } | null = null;
    private macro: string[] = [];
    private queue: string[] = [];
    private typed: string[] = [];
    private jumps: Array<{ buffer: number; pos: Pos }> = [];
    private jumpIndex = 0;
    private want = 0;
    private quickfix: Array<{ name: string; row: number; col: number }> = [];
    private quickfixIndex = 0;
    private readonly run: Generator<undefined, never, string>;

    constructor(specs: BufferSpec[]) {
        this.buffers = specs.map(spec => this.makeBuffer(spec));
        this.want = this.cur.col;
        this.scrollToCursor();
        this.run = this.loop();
        this.run.next();
    }

    get buffer(): Buffer {
        return this.buffers[this.windows[this.activeWindow] ?? 0] ?? (this.buffers[0] as Buffer);
    }

    get lines(): string[] {
        return this.buffer.lines;
    }

    get cur(): Pos {
        return this.buffer.cur;
    }

    set cur(pos: Pos) {
        this.buffer.cur = { row: pos.row, col: pos.col };
    }

    get text(): string {
        return this.lines.join('\n');
    }

    press(key: string): void {
        if (this.closed) {
            this.closed = false;
            this.message = 'Reopened';
            return;
        }
        if (this.recording) this.macro.push(key);
        this.queue.push(key);
        // The cap stops a macro that calls itself
        for (let steps = 0; this.queue.length && steps < 5000; steps++) {
            this.run.next(this.queue.shift() as string);
        }
        this.queue = [];
    }

    /** The selection as the screen should paint it: does it cover this cell? */
    isSelected(row: number, col: number): boolean {
        if (!this.mode.startsWith('visual')) return false;
        const [a, b] = this.ordered(this.anchor, this.cur);
        if (row < a.row || row > b.row) return false;
        if (this.mode === 'visual-line') return true;
        if (this.mode === 'visual-block') {
            return col >= Math.min(this.anchor.col, this.cur.col) && col <= Math.max(this.anchor.col, this.cur.col);
        }
        return (row > a.row || col >= a.col) && (row < b.row || col <= b.col);
    }

    searchRegex(): RegExp | null {
        return this.highlightSearch && this.search ? toRegex(this.search) : null;
    }

    // ---------------------------------------------------------------- helpers

    private makeBuffer(spec: BufferSpec): Buffer {
        const lines = spec.lines.length ? [...spec.lines] : [''];
        const [row, col] = spec.cursor ?? [0, 0];
        return {
            name: spec.name,
            lines,
            cur: { row, col },
            saved: lines.join('\n'),
            undo: [],
            redo: [],
            marks: new Map(),
            diagnostics: spec.diagnostics ?? []
        };
    }

    private line(row: number): string {
        return this.lines[row] ?? '';
    }

    private setLines(text: string): void {
        this.buffer.lines = text.split('\n');
    }

    private offset(pos: Pos): number {
        let total = 0;
        for (let row = 0; row < pos.row; row++) total += this.line(row).length + 1;
        return total + Math.min(pos.col, this.line(pos.row).length);
    }

    private position(offset: number): Pos {
        let left = Math.max(0, offset);
        for (let row = 0; row < this.lines.length; row++) {
            const length = this.line(row).length;
            if (left <= length) return { row, col: left };
            left -= length + 1;
        }
        const row = this.lines.length - 1;
        return { row, col: this.line(row).length };
    }

    private ordered(a: Pos, b: Pos): [Pos, Pos] {
        return a.row < b.row || (a.row === b.row && a.col <= b.col) ? [a, b] : [b, a];
    }

    private clamp(pos: Pos, past = false): Pos {
        const row = Math.max(0, Math.min(pos.row, this.lines.length - 1));
        const max = this.line(row).length - (past ? 0 : 1);
        return { row, col: Math.max(0, Math.min(pos.col, max)) };
    }

    private scrollToCursor(): void {
        const { row } = this.cur;
        if (row < this.top) this.top = row;
        if (row >= this.top + VIEW_HEIGHT) this.top = row - VIEW_HEIGHT + 1;
        this.top = Math.max(0, Math.min(this.top, this.lines.length - 1));
    }

    private pushJump(): void {
        this.jumps = this.jumps.slice(0, this.jumpIndex);
        this.jumps.push({ buffer: this.windows[this.activeWindow] ?? 0, pos: { ...this.cur } });
        this.jumpIndex = this.jumps.length;
    }

    private goJump(delta: number): void {
        if (delta < 0 && this.jumpIndex === this.jumps.length) {
            this.pushJump();
            this.jumpIndex--;
        }
        const target = this.jumps[this.jumpIndex + delta];
        if (!target) return;
        this.jumpIndex += delta;
        this.windows[this.activeWindow] = target.buffer;
        this.cur = this.clamp(target.pos);
        this.log.add(delta < 0 ? 'jump-back' : 'jump-forward');
    }

    private *key(): Step<string> {
        const key: string = yield;
        this.typed.push(key);
        this.pending += key === ' ' ? '␣' : key;
        return key;
    }

    // ---------------------------------------------------------------- main loop

    private *loop(): Generator<undefined, never, string> {
        for (;;) {
            this.typed = [];
            this.pending = '';
            const first = yield* this.key();
            const buffer = this.buffer;
            const before: Snapshot = { lines: [...buffer.lines], cur: { ...buffer.cur } };
            this.message = '';
            this.popup = null;
            const keepWant = yield* this.normal(first);
            this.mode = 'normal';
            this.commandLine = '';
            const changed = buffer.lines.join('\n') !== before.lines.join('\n');
            const isHistory = first === 'u' || first === '<C-r>';
            if (changed && !isHistory) {
                buffer.undo.push(before);
                buffer.redo = [];
                if (first !== '.' && first !== '@') this.lastChange = [...this.typed];
            }
            this.cur = this.clamp(this.cur);
            if (!keepWant) this.want = this.cur.col;
            this.scrollToCursor();
            this.pending = '';
        }
    }

    /** Runs one normal mode command. True keeps the column that j and k aim for. */
    private *normal(first: string): Step<boolean> {
        let key = first;
        let register = '"';
        let digits = '';
        for (;;) {
            if (key === '"') {
                register = yield* this.key();
                key = yield* this.key();
            } else if (/^[0-9]$/.test(key) && (digits || key !== '0')) {
                digits += key;
                key = yield* this.key();
            } else break;
        }
        const count = Number(digits || '1');

        if (key === 'd' || key === 'c' || key === 'y' || key === '>' || key === '<' || key === '=') {
            yield* this.operator(key, count, digits !== '', register);
            return false;
        }

        switch (key) {
            case 'i':
                yield* this.insert(this.cur);
                return false;
            case 'a':
                yield* this.insert({
                    row: this.cur.row,
                    col: Math.min(this.cur.col + 1, this.line(this.cur.row).length)
                });
                return false;
            case 'I':
                yield* this.insert({ row: this.cur.row, col: indentOf(this.line(this.cur.row)).length });
                return false;
            case 'A':
                yield* this.insert({ row: this.cur.row, col: this.line(this.cur.row).length });
                return false;
            case 'o':
            case 'O': {
                const current = this.line(this.cur.row);
                const indent = indentOf(current) + (key === 'o' && /[{([]\s*$/.test(current) ? INDENT : '');
                const row = this.cur.row + (key === 'o' ? 1 : 0);
                this.lines.splice(row, 0, indent);
                yield* this.insert({ row, col: indent.length });
                return false;
            }
            case 'R':
                yield* this.insert(this.cur, true);
                return false;
            case 'v':
            case 'V':
            case '<C-v>':
                yield* this.visual(key === 'v' ? 'visual' : key === 'V' ? 'visual-line' : 'visual-block', this.cur);
                return false;
            case 'x':
            case 'X': {
                const at = this.offset(this.cur);
                const col = this.cur.col;
                const length = this.line(this.cur.row).length;
                const n = key === 'X' ? Math.min(count, col) : Math.min(count, length - col);
                const a = key === 'X' ? at - n : at;
                this.remove({ type: 'char', a, b: a + n }, register);
                return false;
            }
            case 's': {
                const to = yield* this.jumpTo();
                if (to) {
                    this.pushJump();
                    this.cur = to;
                }
                return false;
            }
            case 'S':
                this.message = 'S is Flash Treesitter in LazyVim (not simulated). cc changes a line';
                return true;
            case 'D':
            case 'C': {
                const range: Range = {
                    type: 'char',
                    a: this.offset(this.cur),
                    b: this.offset({ row: this.cur.row, col: this.line(this.cur.row).length })
                };
                if (key === 'C') yield* this.change(range, register);
                else this.remove(range, register);
                return false;
            }
            case 'Y':
                this.yank({ type: 'line', r1: this.cur.row, r2: this.cur.row + count - 1 }, register);
                return false;
            case 'p':
            case 'P':
                this.paste(register, key === 'p', count);
                return false;
            case 'r': {
                const ch = yield* this.key();
                const line = this.line(this.cur.row);
                if (ch.length === 1 && this.cur.col + count <= line.length) {
                    this.lines[this.cur.row] =
                        line.slice(0, this.cur.col) + ch.repeat(count) + line.slice(this.cur.col + count);
                    this.cur = { row: this.cur.row, col: this.cur.col + count - 1 };
                }
                return false;
            }
            case '~': {
                const line = this.line(this.cur.row);
                const end = Math.min(line.length, this.cur.col + count);
                this.changeCase({
                    type: 'char',
                    a: this.offset(this.cur),
                    b: this.offset({ row: this.cur.row, col: end })
                });
                this.cur = { row: this.cur.row, col: end };
                return false;
            }
            case 'J':
                this.join(this.cur.row, Math.max(1, count - 1));
                return false;
            case 'u':
            case '<C-r>':
                for (let i = 0; i < count; i++) this.history(key === 'u');
                return false;
            case '.':
                if (this.lastChange.length) this.queue.unshift(...this.lastChange);
                return false;
            case 'm': {
                const name = yield* this.key();
                this.buffer.marks.set(name, { ...this.cur });
                this.message = `Mark ${name} set`;
                return true;
            }
            case 'q':
                if (this.recording) {
                    this.macro.pop();
                    this.registers.set(this.recording, { text: this.macro.join(''), type: 'char' });
                    this.message = `Recorded @${this.recording}`;
                    this.recording = '';
                } else {
                    const name = yield* this.key();
                    if (/^[a-z]$/.test(name)) {
                        this.recording = name;
                        this.macro = [];
                    }
                }
                return true;
            case '@': {
                let name = yield* this.key();
                if (name === '@') name = this.lastMacro;
                const stored = this.registers.get(name);
                if (!stored) return true;
                this.lastMacro = name;
                this.log.add('macro');
                const keys = parseKeys(stored.text);
                for (let i = 0; i < count; i++) this.queue.unshift(...keys);
                return false;
            }
            case 'Z': {
                const next = yield* this.key();
                if (next === 'Z') this.command('x');
                else if (next === 'Q') this.command('q!');
                return true;
            }
            case 'z': {
                const next = yield* this.key();
                const offset = next === 'z' ? Math.floor(VIEW_HEIGHT / 2) : next === 'b' ? VIEW_HEIGHT - 1 : 0;
                if (next === 'z' || next === 't' || next === 'b') {
                    this.top = Math.max(0, this.cur.row - offset);
                    this.log.add(`z${next}`);
                }
                return true;
            }
            case ':':
            case '/':
            case '?':
                yield* this.prompt(key, count);
                return false;
            case '<C-d>':
            case '<C-u>':
            case '<C-f>':
            case '<C-b>': {
                const size = key === '<C-d>' || key === '<C-u>' ? VIEW_HEIGHT / 2 : VIEW_HEIGHT;
                const delta = key === '<C-d>' || key === '<C-f>' ? size : -size;
                this.top = Math.max(0, Math.min(this.top + delta, this.lines.length - 1));
                this.cur = this.clamp({ row: this.cur.row + delta, col: this.want });
                this.log.add(key);
                return true;
            }
            case '<C-o>':
                this.goJump(-1);
                return false;
            case '<C-i>':
            case '<Tab>':
                this.goJump(1);
                return false;
            case 'H':
            case 'L':
                // LazyVim maps Shift+H and Shift+L to the buffer tabs when there is more than one
                if ((first === 'H' || first === 'L') && this.buffers.length > 1) {
                    this.cycleBuffer(key === 'L' ? 1 : -1);
                    return false;
                }
                break;
            case 'K':
                this.hover();
                return true;
            case '<C-/>':
                this.terminal = !this.terminal;
                this.log.add(this.terminal ? 'terminal' : 'terminal-closed');
                return true;
            case '<C-h>':
            case '<C-k>':
                this.focusWindow(-1);
                return false;
            case '<C-l>':
            case '<C-j>':
                this.focusWindow(1);
                return false;
            case '<A-j>':
            case '<A-k>':
                this.moveRows(this.cur.row, this.cur.row, key === '<A-j>' ? count : -count);
                return false;
            case '<Esc>':
                this.highlightSearch = false;
                this.terminal = false;
                return true;
            case ' ':
            case '<Space>':
                yield* this.leader();
                return false;
            case 'g': {
                const next = yield* this.key();
                if (next === 'd') {
                    this.definition();
                    return false;
                }
                if (next === 'r') {
                    this.references();
                    return false;
                }
                if (next === 'v') {
                    const last = this.lastVisual;
                    if (last) {
                        this.cur = last.cur;
                        this.log.add('reselect');
                        yield* this.visual(last.mode, last.anchor);
                    }
                    return false;
                }
                if (next === 'c' || next === 'u' || next === 'U' || next === '~') {
                    yield* this.operator(`g${next}`, count, digits !== '', register);
                    return false;
                }
                const motion = yield* this.motion(`g${next}`, count, digits !== '');
                this.move(motion, key);
                return false;
            }
            case ']':
            case '[': {
                const next = yield* this.key();
                if (next === 'd') this.diagnostic(key === ']' ? 1 : -1);
                else if (next === 'q') this.quickfixStep(key === ']' ? 1 : -1);
                return false;
            }
        }

        const motion = yield* this.motion(key, count, digits !== '');
        if (!motion) {
            if (key.length === 1 || key.startsWith('<C-')) this.message = `${key} is not supported in this simulator`;
            return true;
        }
        this.move(motion, key);
        return ['j', 'k', '<Down>', '<Up>'].includes(key);
    }

    private move(motion: Motion | null, key: string): void {
        if (!motion) return;
        if (motion.jump) this.pushJump();
        this.cur = this.clamp(motion.to);
        this.log.add(`motion:${key}`);
    }

    // ---------------------------------------------------------------- motions

    private *motion(input: string, count: number, hasCount: boolean): Step<Motion | null> {
        const key = ARROWS[input] ?? input;
        const { row, col } = this.cur;
        const line = this.line(row);
        const last = this.lines.length - 1;
        const at = (r: number): Pos => {
            const target = Math.max(0, Math.min(r, last));
            return { row: target, col: firstNonBlank(this.line(target)) };
        };
        switch (key) {
            case 'h':
            case '<BS>':
                return { to: { row, col: Math.max(0, col - count) }, kind: 'excl' };
            case 'l':
                return { to: { row, col: Math.min(line.length, col + count) }, kind: 'excl' };
            case 'j':
            case 'k': {
                const target = Math.max(0, Math.min(row + (key === 'j' ? count : -count), last));
                return { to: { row: target, col: this.want }, kind: 'line' };
            }
            case '+':
            case '<CR>':
                return { to: at(row + count), kind: 'line' };
            case '-':
                return { to: at(row - count), kind: 'line' };
            case '0':
                return { to: { row, col: 0 }, kind: 'excl' };
            case '^':
                return { to: { row, col: indentOf(line).length }, kind: 'excl' };
            case '$': {
                const target = Math.min(last, row + count - 1);
                return { to: { row: target, col: Math.max(0, this.line(target).length - 1) }, kind: 'incl' };
            }
            case '|':
                return { to: { row, col: count - 1 }, kind: 'excl' };
            case 'w':
            case 'W':
            case 'b':
            case 'B':
            case 'e':
            case 'E':
            case 'ge': {
                let offset = this.offset(this.cur);
                for (let i = 0; i < count; i++) offset = this.word(offset, key);
                return {
                    to: this.position(offset),
                    kind: key === 'e' || key === 'E' || key === 'ge' ? 'incl' : 'excl'
                };
            }
            case 'G':
                return { to: at(hasCount ? count - 1 : last), kind: 'line', jump: true };
            case 'gg':
                return { to: at(count - 1), kind: 'line', jump: true };
            case 'H':
                return { to: at(this.top + count - 1), kind: 'line', jump: true };
            case 'M':
                return {
                    to: at(this.top + Math.floor((Math.min(VIEW_HEIGHT, this.lines.length - this.top) - 1) / 2)),
                    kind: 'line',
                    jump: true
                };
            case 'L':
                return {
                    to: at(Math.min(this.top + VIEW_HEIGHT - 1, last) - count + 1),
                    kind: 'line',
                    jump: true
                };
            case '{':
            case '}': {
                const step = key === '}' ? 1 : -1;
                let r = row;
                for (let i = 0; i < count; i++) {
                    r += step;
                    while (r > 0 && r < last && this.line(r) !== '') r += step;
                }
                r = Math.max(0, Math.min(r, last));
                const end = r === last && key === '}' ? Math.max(0, this.line(r).length - 1) : 0;
                return { to: { row: r, col: end }, kind: 'excl', jump: true };
            }
            case '%': {
                const match = this.matchBracket();
                return match ? { to: match, kind: 'incl', jump: true } : null;
            }
            case 'f':
            case 'F':
            case 't':
            case 'T': {
                const ch = yield* this.key();
                this.lastFind = { key, ch };
                return this.find(key, ch, count, false);
            }
            case ';':
            case ',': {
                if (!this.lastFind) return null;
                const { key: kind, ch } = this.lastFind;
                const flipped = kind === kind.toLowerCase() ? kind.toUpperCase() : kind.toLowerCase();
                return this.find(key === ';' ? kind : flipped, ch, count, true);
            }
            case 'n':
            case 'N': {
                const direction = key === 'n' ? this.searchDirection : -this.searchDirection;
                const to = this.searchFrom(this.offset(this.cur), direction, count);
                return to ? { to, kind: 'excl', jump: true } : null;
            }
            case '*':
            case '#': {
                const word = this.wordUnderCursor();
                if (!word) return null;
                this.search = `\\b${escapeRegex(word.text)}\\b`;
                this.searchDirection = key === '*' ? 1 : -1;
                const from = this.offset({ row, col: word.start });
                const to = this.searchFrom(from, this.searchDirection, count);
                return to ? { to, kind: 'excl', jump: true } : null;
            }
            case "'":
            case '`': {
                const name = yield* this.key();
                const mark = this.buffer.marks.get(name);
                if (!mark) {
                    this.message = `Mark ${name} not set`;
                    return null;
                }
                return key === "'"
                    ? { to: at(mark.row), kind: 'line', jump: true }
                    : { to: mark, kind: 'excl', jump: true };
            }
            default:
                return null;
        }
    }

    private word(from: number, key: string): number {
        const text = this.text;
        const big = key === 'W' || key === 'B' || key === 'E';
        const cls = (i: number): number => charClass(text[i], big);
        const emptyLine = (i: number): boolean => text[i] === '\n' && text[i - 1] === '\n';
        let i = from;
        if (key === 'w' || key === 'W') {
            const start = cls(i);
            if (start) while (i < text.length && cls(i) === start) i++;
            while (i < text.length && cls(i) === 0) {
                i++;
                if (emptyLine(i)) break;
            }
            return i;
        }
        if (key === 'b' || key === 'B') {
            i--;
            while (i > 0 && cls(i) === 0 && !emptyLine(i)) i--;
            const start = cls(i);
            while (start && i > 0 && cls(i - 1) === start) i--;
            return Math.max(0, i);
        }
        if (key === 'ge') {
            const start = cls(i);
            if (start) while (i >= 0 && cls(i) === start) i--;
            while (i > 0 && cls(i) === 0) i--;
            return Math.max(0, i);
        }
        i++;
        while (i < text.length && cls(i) === 0) i++;
        const start = cls(i);
        while (i + 1 < text.length && cls(i + 1) === start) i++;
        return Math.min(i, text.length - 1);
    }

    private find(key: string, ch: string, count: number, repeat: boolean): Motion | null {
        const { row, col } = this.cur;
        const line = this.line(row);
        const forward = key === 'f' || key === 't';
        const till = key === 't' || key === 'T';
        const step = forward ? 1 : -1;
        // A repeated t would otherwise stick in front of the same character
        let i = col + (repeat && till ? step : 0);
        for (let n = 0; n < count; n++) {
            i = forward ? line.indexOf(ch, i + 1) : i > 0 ? line.lastIndexOf(ch, i - 1) : -1;
            if (i < 0) return null;
        }
        return { to: { row, col: till ? i - step : i }, kind: forward ? 'incl' : 'excl' };
    }

    private matchBracket(): Pos | null {
        const text = this.text;
        const line = this.line(this.cur.row);
        let col = this.cur.col;
        while (col < line.length && !'()[]{}'.includes(line.charAt(col))) col++;
        if (col >= line.length) return null;
        const start = this.offset({ row: this.cur.row, col });
        const ch = line.charAt(col);
        const pair = PAIRS[ch];
        if (!pair) return null;
        const step = ch === pair[0] ? 1 : -1;
        const found = this.scanBracket(text, start, step, pair);
        return found === null ? null : this.position(found);
    }

    /** From a bracket, or from inside a pair, walks to the unmatched partner. */
    private scanBracket(text: string, start: number, step: number, [open, close]: [string, string]): number | null {
        const same = step === 1 ? open : close;
        const other = step === 1 ? close : open;
        let depth = 0;
        for (let i = start + step; i >= 0 && i < text.length; i += step) {
            if (text[i] === same) depth++;
            else if (text[i] === other) {
                if (depth === 0) return i;
                depth--;
            }
        }
        return null;
    }

    private searchFrom(from: number, direction: number, count: number): Pos | null {
        if (!this.search) return null;
        const found = [...this.text.matchAll(toRegex(this.search))].map(m => m.index);
        if (!found.length) {
            this.message = `Pattern not found: ${this.search}`;
            return null;
        }
        this.highlightSearch = true;
        let at = from;
        for (let i = 0; i < count; i++) {
            at =
                direction > 0
                    ? (found.find(index => index > at) ?? (found[0] as number))
                    : ([...found].reverse().find(index => index < at) ?? (found.at(-1) as number));
        }
        return this.position(at);
    }

    private wordUnderCursor(): { text: string; start: number } | null {
        for (const match of this.line(this.cur.row).matchAll(/[\p{L}\p{N}_]+/gu)) {
            if (match.index + match[0].length > this.cur.col) return { text: match[0], start: match.index };
        }
        return null;
    }

    // ---------------------------------------------------------------- operators and text objects

    private *operator(op: string, count: number, hasCount: boolean, register: string): Step<void> {
        let key = yield* this.key();
        let digits = '';
        while (/^[0-9]$/.test(key) && (digits || key !== '0')) {
            digits += key;
            key = yield* this.key();
        }
        const total = count * Number(digits || '1');
        let range: Range | null = null;
        // Doubled operator: dd, yy, >>, gcc, guu
        if (key === op || key === op.slice(-1)) {
            range = { type: 'line', r1: this.cur.row, r2: this.cur.row + total - 1 };
        } else if (key === 'i' || key === 'a') {
            const object = yield* this.key();
            range = this.textObject(key === 'a', object);
        } else {
            const onWord = charClass(this.line(this.cur.row)[this.cur.col], false) !== 0;
            if (op === 'c' && onWord && (key === 'w' || key === 'W')) {
                // cw stops at the end of the word, as in Vim. Starting one back keeps a one letter word to itself
                const a = this.offset(this.cur);
                let end = a - 1;
                for (let i = 0; i < total; i++) end = this.word(end, key === 'w' ? 'e' : 'E');
                range = { type: 'char', a, b: end + 1 };
            } else {
                const full = key === 'g' ? `g${yield* this.key()}` : key;
                if (full === 'gn') {
                    range = this.matchRange();
                    // Without a match, the rest of a repeated cgn must not run as commands
                    if (!range) this.queue = [];
                } else {
                    const motion = yield* this.motion(full, total, hasCount || digits !== '');
                    if (motion) range = this.rangeTo(motion, full);
                }
            }
        }
        if (!range) return;
        yield* this.apply(op, range, register);
    }

    private rangeTo(motion: Motion, key: string): Range {
        const from = this.cur;
        if (motion.kind === 'line') {
            const [r1, r2] = [from.row, motion.to.row].sort((a, b) => a - b) as [number, number];
            return { type: 'line', r1, r2 };
        }
        const [start, end] = this.ordered(from, motion.to);
        const a = this.offset(start);
        let b = this.offset(end) + (motion.kind === 'incl' ? 1 : 0);
        const crossed = end.row > start.row;
        // dw on the last word of a line leaves the line break alone
        if ((key === 'w' || key === 'W') && crossed) b = this.offset({ row: start.row, col: Infinity });
        else if (motion.kind === 'excl' && crossed && end.col === 0) b--;
        return { type: 'char', a, b };
    }

    private textObject(around: boolean, object: string): Range | null {
        const { row, col } = this.cur;
        const line = this.line(row);
        const at = (c: number): number => this.offset({ row, col: c });
        if (object === 'w' || object === 'W') {
            const big = object === 'W';
            const cls = charClass(line[col], big);
            let start = col;
            let end = col + 1;
            while (start > 0 && charClass(line[start - 1], big) === cls) start--;
            while (end < line.length && charClass(line[end], big) === cls) end++;
            if (around) {
                const wordEnd = end;
                while (end < line.length && /\s/.test(line.charAt(end))) end++;
                if (end === wordEnd) while (start > 0 && /\s/.test(line.charAt(start - 1))) start--;
            }
            return { type: 'char', a: at(start), b: at(end) };
        }
        if (object === '"' || object === "'" || object === '`') {
            const quotes = [...line.matchAll(new RegExp(object, 'g'))].map(m => m.index);
            for (let i = 0; i + 1 < quotes.length; i += 2) {
                const open = quotes[i] as number;
                const close = quotes[i + 1] as number;
                if (col <= close) {
                    return { type: 'char', a: at(around ? open : open + 1), b: at(around ? close + 1 : close) };
                }
            }
            return null;
        }
        if (object === 'p') {
            const blank = this.line(row) === '';
            let r1 = row;
            let r2 = row;
            while (r1 > 0 && (this.line(r1 - 1) === '') === blank) r1--;
            while (r2 < this.lines.length - 1 && (this.line(r2 + 1) === '') === blank) r2++;
            if (around) while (r2 < this.lines.length - 1 && this.line(r2 + 1) === '') r2++;
            return { type: 'line', r1, r2 };
        }
        if (object === 't') return this.tagObject(around);
        const pair = PAIRS[object];
        if (!pair) return null;
        const text = this.text;
        const here = this.offset(this.cur);
        let open = text[here] === pair[0] ? here : this.scanBracket(text, here, -1, pair);
        // Like Vim, look ahead on the line when the cursor is before the brackets
        if (open === null) {
            const ahead = line.indexOf(pair[0], col);
            if (ahead >= 0) open = at(ahead);
        }
        if (open === null) return null;
        const close = this.scanBracket(text, open, 1, pair);
        if (close === null) return null;
        return { type: 'char', a: around ? open : open + 1, b: around ? close + 1 : close };
    }

    private *apply(op: string, range: Range, register: string): Step<void> {
        const rows = this.rowsOf(range);
        if (op === 'd') this.remove(range, register);
        else if (op === 'c') yield* this.change(range, register);
        else if (op === 'y') {
            this.yank(range, register);
            const start = range.type === 'char' ? this.position(range.a) : { row: rows[0], col: this.cur.col };
            this.cur = this.clamp(start);
        } else if (op === '>' || op === '<') this.indent(rows, op === '>');
        else if (op === '=') this.reindent(rows[0], rows[1]);
        else if (op === 'gc') this.comment(rows);
        else this.changeCase(range, op === 'gu' ? 'lower' : op === 'gU' ? 'upper' : 'toggle');
    }

    private rowsOf(range: Range): [number, number] {
        if (range.type !== 'char') return [range.r1, Math.min(range.r2, this.lines.length - 1)];
        return [this.position(range.a).row, this.position(Math.max(range.a, range.b - 1)).row];
    }

    private content(range: Range): string {
        if (range.type === 'char') return this.text.slice(range.a, range.b);
        const rows = this.lines.slice(range.r1, range.r2 + 1);
        if (range.type === 'line') return rows.join('\n');
        return rows.map(line => line.slice(range.c1, range.c2 + 1)).join('\n');
    }

    private yank(range: Range, register: string, isDelete = false): void {
        if (register === '_') return;
        const value: Register = { text: this.content(range), type: range.type };
        this.registers.set(register, value);
        this.registers.set('"', value);
        if (!isDelete) this.registers.set('0', value);
    }

    private remove(range: Range, register: string): void {
        this.yank(range, register, true);
        if (register === '_') this.log.add('black-hole');
        if (range.type === 'char') {
            const text = this.text;
            this.setLines(text.slice(0, range.a) + text.slice(range.b));
            this.cur = this.clamp(this.position(range.a), true);
        } else if (range.type === 'line') {
            this.lines.splice(range.r1, range.r2 - range.r1 + 1);
            if (!this.lines.length) this.lines.push('');
            const row = Math.min(range.r1, this.lines.length - 1);
            this.cur = { row, col: firstNonBlank(this.line(row)) };
        } else {
            for (let row = range.r1; row <= range.r2; row++) {
                this.lines[row] = this.line(row).slice(0, range.c1) + this.line(row).slice(range.c2 + 1);
            }
            this.cur = { row: range.r1, col: range.c1 };
        }
    }

    private *change(range: Range, register: string): Step<void> {
        if (range.type === 'line') {
            const indent = indentOf(this.line(range.r1));
            this.yank(range, register, true);
            this.lines.splice(range.r1, range.r2 - range.r1 + 1, indent);
            yield* this.insert({ row: range.r1, col: indent.length });
        } else if (range.type === 'block') {
            this.remove(range, register);
            yield* this.blockInsert(range.r1, range.r2, range.c1);
        } else {
            this.remove(range, register);
            yield* this.insert(this.position(range.a));
        }
    }

    private paste(register: string, after: boolean, count: number): void {
        const value = this.registers.get(register);
        if (!value) {
            this.message = `Nothing in register ${register}`;
            return;
        }
        if (register === '+') this.log.add('clipboard-paste');
        this.log.add(`paste:${register}`);
        const { row, col } = this.cur;
        if (value.type === 'line') {
            const at = row + (after ? 1 : 0);
            const added = Array.from({ length: count }, () => value.text.split('\n')).flat();
            this.lines.splice(at, 0, ...added);
            this.cur = { row: at, col: firstNonBlank(this.line(at)) };
            return;
        }
        const column = after && this.line(row).length ? col + 1 : col;
        if (value.type === 'block') {
            value.text.split('\n').forEach((piece, i) => {
                const line = (this.lines[row + i] ?? '').padEnd(column);
                this.lines[row + i] = line.slice(0, column) + piece + line.slice(column);
            });
            return;
        }
        const offset = this.offset({ row, col: column });
        const added = value.text.repeat(count);
        this.setLines(this.text.slice(0, offset) + added + this.text.slice(offset));
        this.cur = this.position(offset + Math.max(0, added.length - 1));
    }

    private indent([r1, r2]: [number, number], right: boolean): void {
        for (let row = r1; row <= r2; row++) {
            const line = this.line(row);
            if (right) this.lines[row] = line ? INDENT + line : line;
            else this.lines[row] = line.replace(/^ {1,4}/, '');
        }
        this.cur = { row: r1, col: firstNonBlank(this.line(r1)) };
    }

    private reindent(r1: number, r2: number): void {
        let depth = 0;
        for (let row = 0; row <= r2; row++) {
            const bare = this.line(row).trim();
            const closing = /^[})\]]/.test(bare) ? 1 : 0;
            if (row >= r1) this.lines[row] = bare ? INDENT.repeat(Math.max(0, depth - closing)) + bare : '';
            for (const ch of bare) {
                if ('{(['.includes(ch)) depth++;
                else if ('})]'.includes(ch)) depth--;
            }
        }
        this.cur = { row: r1, col: firstNonBlank(this.line(r1)) };
    }

    private comment([r1, r2]: [number, number]): void {
        const rows = this.lines.slice(r1, r2 + 1).filter(line => line.trim());
        const uncomment = rows.every(line => line.trimStart().startsWith('//'));
        for (let row = r1; row <= r2; row++) {
            const line = this.line(row);
            if (!line.trim()) continue;
            this.lines[row] = uncomment ? line.replace(/\/\/ ?/, '') : `${indentOf(line)}// ${line.trimStart()}`;
        }
        this.cur = { row: r1, col: firstNonBlank(this.line(r1)) };
    }

    private changeCase(range: Range, to: 'upper' | 'lower' | 'toggle' = 'toggle'): void {
        const convert = (text: string): string => {
            if (to === 'upper') return text.toUpperCase();
            if (to === 'lower') return text.toLowerCase();
            return Array.from(text)
                .map(c => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
                .join('');
        };
        if (range.type === 'char') {
            const text = this.text;
            this.setLines(text.slice(0, range.a) + convert(text.slice(range.a, range.b)) + text.slice(range.b));
            this.cur = this.position(range.a);
            return;
        }
        const c1 = range.type === 'block' ? range.c1 : 0;
        const c2 = range.type === 'block' ? range.c2 + 1 : Infinity;
        for (let row = range.r1; row <= range.r2; row++) {
            const line = this.line(row);
            this.lines[row] = line.slice(0, c1) + convert(line.slice(c1, c2)) + line.slice(c2);
        }
        this.cur = { row: range.r1, col: c1 };
    }

    private join(row: number, times: number): void {
        for (let i = 0; i < times && row + 1 < this.lines.length; i++) {
            const head = this.line(row).trimEnd();
            const tail = this.line(row + 1).trimStart();
            this.lines.splice(row, 2, head && tail ? `${head} ${tail}` : head + tail);
            this.cur = { row, col: head.length };
        }
    }

    private moveRows(r1: number, r2: number, delta: number): void {
        const target = Math.max(0, Math.min(r1 + delta, this.lines.length - (r2 - r1 + 1)));
        const moved = this.lines.splice(r1, r2 - r1 + 1);
        this.lines.splice(target, 0, ...moved);
        this.cur = { row: this.cur.row + target - r1, col: this.cur.col };
        this.anchor = { row: this.anchor.row + target - r1, col: this.anchor.col };
    }

    private history(undo: boolean): void {
        const buffer = this.buffer;
        const from = undo ? buffer.undo : buffer.redo;
        const to = undo ? buffer.redo : buffer.undo;
        const snapshot = from.pop();
        if (!snapshot) {
            this.message = undo ? 'Already at oldest change' : 'Already at newest change';
            return;
        }
        to.push({ lines: [...buffer.lines], cur: { ...buffer.cur } });
        buffer.lines = snapshot.lines;
        buffer.cur = snapshot.cur;
        this.log.add(undo ? 'undo' : 'redo');
    }

    // ---------------------------------------------------------------- insert and visual

    private *insert(start: Pos, replace = false): Step<void> {
        this.mode = replace ? 'replace' : 'insert';
        this.log.add('insert');
        this.cur = this.clamp(start, true);
        for (;;) {
            this.scrollToCursor();
            this.pending = '';
            const key = yield* this.key();
            const { row, col } = this.cur;
            const line = this.line(row);
            if (key === '<Esc>' || key === '<C-[>' || key === '<C-c>') break;
            if (key === '<CR>') {
                const indent = indentOf(line.slice(0, col)) + (/[{([]\s*$/.test(line.slice(0, col)) ? INDENT : '');
                this.lines.splice(row, 1, line.slice(0, col), indent + line.slice(col));
                this.cur = { row: row + 1, col: indent.length };
            } else if (key === '<BS>') {
                if (col > 0) {
                    this.lines[row] = line.slice(0, col - 1) + line.slice(col);
                    this.cur = { row, col: col - 1 };
                } else if (row > 0) {
                    const above = this.line(row - 1);
                    this.lines.splice(row - 1, 2, above + line);
                    this.cur = { row: row - 1, col: above.length };
                }
            } else if (key === '<Del>') {
                this.lines[row] = line.slice(0, col) + line.slice(col + 1);
            } else if (key === '<C-w>') {
                const head = line.slice(0, col).replace(/(\w+|[^\w\s]+)?\s*$/, '');
                this.lines[row] = head + line.slice(col);
                this.cur = { row, col: head.length };
            } else if (ARROWS[key]) {
                const dx = key === '<Left>' ? -1 : key === '<Right>' ? 1 : 0;
                const dy = key === '<Up>' ? -1 : key === '<Down>' ? 1 : 0;
                this.cur = this.clamp({ row: row + dy, col: col + dx }, true);
            } else if (key === '<A-j>' || key === '<A-k>') {
                this.moveRows(row, row, key === '<A-j>' ? 1 : -1);
            } else if (key === '<Tab>' || key === '<Space>' || key.length === 1) {
                const ch = key === '<Tab>' ? INDENT : key === '<Space>' ? ' ' : key;
                this.lines[row] = line.slice(0, col) + ch + line.slice(col + (replace ? 1 : 0));
                this.cur = { row, col: col + ch.length };
            }
        }
        this.cur = { row: this.cur.row, col: Math.max(0, this.cur.col - 1) };
        this.mode = 'normal';
    }

    /** Types on the first row of a block, then repeats it on the others. */
    private *blockInsert(r1: number, r2: number, column: number): Step<void> {
        const before = this.line(r1).padEnd(column);
        this.lines[r1] = before;
        const rowCount = this.lines.length;
        yield* this.insert({ row: r1, col: column });
        if (this.lines.length !== rowCount) return;
        const added = this.line(r1).slice(column, column + this.line(r1).length - before.length);
        if (!added) return;
        for (let row = r1 + 1; row <= r2; row++) {
            const line = this.line(row);
            if (line.length < column) continue;
            this.lines[row] = line.slice(0, column) + added + line.slice(column);
        }
        this.cur = { row: r1, col: column };
        this.log.add('block-insert');
    }

    private *visual(mode: VisualMode, anchor: Pos): Step<void> {
        this.mode = mode;
        this.anchor = { ...anchor };
        this.log.add(mode);
        for (;;) {
            this.scrollToCursor();
            this.pending = '';
            const current: VisualMode = this.mode;
            this.lastVisual = { mode: current, anchor: { ...this.anchor }, cur: { ...this.cur } };
            let key = yield* this.key();
            let digits = '';
            while (/^[0-9]$/.test(key) && (digits || key !== '0')) {
                digits += key;
                key = yield* this.key();
            }
            const count = Number(digits || '1');
            const [a, b] = this.ordered(this.anchor, this.cur);
            const range: Range =
                current === 'visual-line'
                    ? { type: 'line', r1: a.row, r2: b.row }
                    : current === 'visual-block'
                      ? {
                            type: 'block',
                            r1: a.row,
                            r2: b.row,
                            c1: Math.min(this.anchor.col, this.cur.col),
                            c2: Math.max(this.anchor.col, this.cur.col)
                        }
                      : { type: 'char', a: this.offset(a), b: this.offset(b) + 1 };
            const lineRange: Range = { type: 'line', r1: a.row, r2: b.row };

            if (key === '<Esc>' || key === '<C-[>') return;
            if (key === 'v' || key === 'V' || key === '<C-v>') {
                const next = key === 'v' ? 'visual' : key === 'V' ? 'visual-line' : 'visual-block';
                if (next === current) return;
                this.mode = next;
                this.log.add(next);
            } else if (key === 'o' || key === 'O') {
                const swap = this.anchor;
                this.anchor = { ...this.cur };
                this.cur = swap;
                this.log.add('swap-end');
            } else if (key === ':') {
                const text = yield* this.readLine(':', undefined, "'<,'>");
                this.mode = 'normal';
                this.commandLine = '';
                if (text !== null) yield* this.ex(text, [a.row, b.row]);
                return;
            } else if (key === 's') {
                const to = yield* this.jumpTo();
                this.mode = current;
                if (to) this.cur = to;
            } else if (key === 'i' || key === 'a') {
                const object = yield* this.key();
                const found = this.textObject(key === 'a', object);
                if (found?.type === 'char') {
                    this.anchor = this.position(found.a);
                    this.cur = this.position(Math.max(found.a, found.b - 1));
                } else if (found?.type === 'line') {
                    this.mode = 'visual-line';
                    this.anchor = { row: found.r1, col: 0 };
                    this.cur = { row: found.r2, col: 0 };
                }
            } else if ((key === 'I' || key === 'A') && range.type === 'block') {
                this.cur = { row: range.r1, col: range.c1 };
                yield* this.blockInsert(range.r1, range.r2, key === 'I' ? range.c1 : range.c2 + 1);
                return;
            } else if (key === 'd' || key === 'x') {
                this.mode = 'normal';
                this.remove(range, '"');
                return;
            } else if (key === 'y') {
                this.yank(range, '"');
                this.cur = a;
                return;
            } else if (key === 'c') {
                yield* this.change(range, '"');
                return;
            } else if (key === '"') {
                const register = yield* this.key();
                const op = yield* this.key();
                if (op === 'y') {
                    this.yank(range, register);
                    if (register === '+') this.log.add('clipboard-yank');
                } else if (op === 'd' || op === 'x') this.remove(range, register);
                this.cur = this.clamp(a);
                return;
            } else if (key === '>' || key === '<') {
                this.indent([a.row, b.row], key === '>');
                return;
            } else if (key === '=') {
                this.reindent(a.row, b.row);
                return;
            } else if (key === '~' || key === 'u' || key === 'U') {
                this.changeCase(range, key === 'u' ? 'lower' : key === 'U' ? 'upper' : 'toggle');
                return;
            } else if (key === 'J') {
                this.join(a.row, Math.max(1, b.row - a.row));
                return;
            } else if (key === 'p' || key === 'P') {
                const value = this.registers.get('"');
                if (value) {
                    this.remove(range, '_');
                    this.registers.set('"', value);
                    this.paste('"', false, 1);
                }
                return;
            } else if (key === 'r') {
                const ch = yield* this.key();
                const text = this.content(range).replace(/[^\n]/g, ch);
                this.remove(range, '_');
                this.registers.set('r', { text, type: range.type });
                this.paste('r', false, 1);
                return;
            } else if (key === 'g') {
                const next = yield* this.key();
                if (next === 'c') {
                    this.comment([lineRange.r1, lineRange.r2]);
                    this.log.add('visual-comment');
                    return;
                }
                const motion = yield* this.motion(`g${next}`, count, digits !== '');
                if (motion) this.cur = this.clamp(motion.to);
            } else if (key === '<A-j>' || key === '<A-k>') {
                this.moveRows(a.row, b.row, key === '<A-j>' ? count : -count);
            } else {
                const motion = yield* this.motion(key, count, digits !== '');
                if (motion) this.cur = this.clamp(motion.to);
                if (!['j', 'k', '<Up>', '<Down>'].includes(key)) this.want = this.cur.col;
            }
        }
    }

    // ---------------------------------------------------------------- command line

    /** Reads a line of typing for ':', '/', '?' and the mock pickers. Null when cancelled. */
    private *readLine(prefix: string, onType?: (text: string, key: string) => void, initial = ''): Step<string | null> {
        this.mode = 'command';
        let text = initial;
        for (;;) {
            this.commandLine = prefix + text;
            onType?.(text, '');
            this.pending = '';
            const key = yield* this.key();
            if (key === '<Esc>' || key === '<C-[>' || key === '<C-c>') return null;
            if (key === '<CR>') return text;
            if (key === '<BS>') {
                if (!text) return null;
                text = text.slice(0, -1);
            } else if (key === '<Space>') text += ' ';
            else if (key.length === 1) text += key;
            else onType?.(text, key);
        }
    }

    private *prompt(prefix: string, count: number): Step<void> {
        const text = yield* this.readLine(prefix);
        this.mode = 'normal';
        this.commandLine = '';
        if (text === null) return;
        if (prefix !== ':') {
            if (text) this.search = text;
            this.searchDirection = prefix === '/' ? 1 : -1;
            const to = this.searchFrom(this.offset(this.cur), this.searchDirection, count);
            if (to) {
                this.pushJump();
                this.cur = to;
                this.log.add(`search:${prefix}`);
            }
            return;
        }
        yield* this.ex(text);
    }

    /** A ':' command, which may start with a range: %, 2,4 or the Visual selection. */
    private *ex(input: string, selection?: [number, number]): Step<void> {
        const parts = /^\s*(%|'<,'>|\d+,\d+)?(.*)$/.exec(input);
        const range = parts?.[1];
        const rest = parts?.[2] ?? '';
        const last = this.lines.length - 1;
        let rows: [number, number] = [this.cur.row, this.cur.row];
        if (range === '%') rows = [0, last];
        else if (range === "'<,'>") rows = selection ?? rows;
        else if (range) {
            const [from = 1, to = 1] = range.split(',').map(Number);
            rows = [Math.max(0, from - 1), Math.min(last, to - 1)];
        }

        const substitute = /^s\/((?:\\.|[^/])*)\/((?:\\.|[^/])*)(?:\/([gci]*))?$/.exec(rest);
        const global = /^(g|v)\/((?:\\.|[^/])+)\/(.*)$/.exec(rest);
        const normal = /^norm(?:al)?!? (.+)$/.exec(rest);
        if (substitute) {
            const [, pattern = '', replacement = '', flags = ''] = substitute;
            yield* this.substitute(rows, pattern, replacement, flags);
        } else if (global) {
            const [, kind, pattern = '', action = ''] = global;
            this.globalCommand(range ? rows : [0, last], pattern, kind === 'v', action);
        } else if (normal) {
            const matched = Array.from({ length: rows[1] - rows[0] + 1 }, (_, i) => rows[0] + i);
            this.runNormal(matched, normal[1] ?? '');
        } else if (range && !rest) {
            this.cur = this.clamp({ row: rows[1], col: 0 });
        } else this.command(rest.trim());
    }

    private globalCommand([r1, r2]: [number, number], pattern: string, invert: boolean, action: string): void {
        const regex = toRegex(pattern);
        const matched: number[] = [];
        for (let row = r1; row <= r2; row++) {
            if (this.line(row).search(regex) >= 0 !== invert) matched.push(row);
        }
        const normal = /^norm(?:al)?!? (.+)$/.exec(action);
        if (action === 'd') {
            for (const row of [...matched].reverse()) this.lines.splice(row, 1);
            if (!this.lines.length) this.lines.push('');
            this.cur = this.clamp({ row: matched[0] ?? this.cur.row, col: 0 });
            this.message = `${matched.length} fewer lines`;
        } else if (normal) this.runNormal(matched, normal[1] ?? '');
        else {
            this.message = 'Only d and norm work after :g in this simulator';
            return;
        }
        this.log.add('global');
    }

    /** Runs Normal mode keys on each row, each in a scratch editor so the whole thing undoes as one step. */
    private runNormal(rows: number[], keys: string): void {
        let shift = 0;
        for (const original of rows) {
            const row = original + shift;
            const scratch = new Vim([{ name: this.buffer.name, lines: this.lines, cursor: [row, 0] }]);
            for (const [name, value] of this.registers) scratch.registers.set(name, value);
            for (const key of parseKeys(keys)) scratch.press(key);
            if (scratch.mode !== 'normal') scratch.press('<Esc>');
            shift += scratch.lines.length - this.lines.length;
            this.buffer.lines = [...scratch.lines];
            this.cur = this.clamp(scratch.cur);
        }
        this.log.add('normal-command');
    }

    private *substitute(
        [first, last]: [number, number],
        pattern: string,
        replacement: string,
        flags: string
    ): Step<void> {
        this.search = pattern || this.search;
        if (!this.search) return;
        const regex = toRegex(this.search);
        let all = false;
        let changes = 0;
        for (let row = first; row <= last; row++) {
            let from = 0;
            for (;;) {
                const line = this.line(row);
                regex.lastIndex = from;
                const match = regex.exec(line);
                if (!match?.[0]) break;
                let answer = 'y';
                if (flags.includes('c') && !all) {
                    this.cur = { row, col: match.index };
                    this.highlightSearch = true;
                    this.scrollToCursor();
                    this.commandLine = `replace with ${replacement} (y/n/a/q)?`;
                    this.pending = '';
                    answer = yield* this.key();
                    if (answer === 'q' || answer === '<Esc>') return;
                    if (answer === 'a') all = true;
                }
                if (answer === 'n') from = match.index + match[0].length;
                else {
                    this.lines[row] =
                        line.slice(0, match.index) + replacement + line.slice(match.index + match[0].length);
                    from = match.index + replacement.length;
                    changes++;
                    this.cur = { row, col: match.index };
                }
                if (!flags.includes('g')) break;
            }
        }
        this.highlightSearch = false;
        this.message = `${changes} substitution${changes === 1 ? '' : 's'}`;
    }

    private command(input: string): void {
        const grep = /^vim(?:grep)?!?\s+\/(.+?)\//.exec(input);
        if (grep) {
            this.vimgrep(grep[1] ?? '');
            return;
        }
        const [name = '', argument] = input.split(/\s+/);
        if (/^\d+$/.test(name) || name === '$') {
            const row = name === '$' ? this.lines.length - 1 : Number(name) - 1;
            this.pushJump();
            this.cur = this.clamp({ row, col: 0 });
            this.log.add('goto-line');
            return;
        }
        switch (name) {
            case 'w':
                this.save();
                return;
            case 'wq':
            case 'wq!':
            case 'x':
            case 'xa':
            case 'wqa':
                this.save();
                this.quit();
                return;
            case 'q':
            case 'qa':
                if (this.buffers.some(b => b.lines.join('\n') !== b.saved)) {
                    this.message = 'E37: No write since last change (add ! to override)';
                } else this.quit();
                return;
            case 'q!':
            case 'qa!':
                for (const buffer of this.buffers) buffer.lines = buffer.saved.split('\n');
                this.log.add('force-quit');
                this.quit();
                return;
            case 'cn':
            case 'cnext':
            case 'cp':
            case 'cprev':
                this.quickfixStep(name.startsWith('cn') ? 1 : -1);
                return;
            case 'cope':
            case 'copen':
                this.popup = {
                    title: 'Quickfix list',
                    lines: this.quickfix.map(hit => `${hit.name}:${hit.row + 1}`)
                };
                return;
            case 'noh':
            case 'nohlsearch':
                this.highlightSearch = false;
                return;
            case 'Tutor':
                this.open('tutor', TUTOR);
                this.log.add('tutor');
                return;
            case 'e':
                if (argument) this.open(argument);
                return;
            case 'bd':
                this.closeBuffer();
                return;
            case 'bn':
            case 'bp':
                this.cycleBuffer(name === 'bn' ? 1 : -1);
                return;
            case 'vs':
            case 'vsplit':
                this.split('v');
                return;
            case 'sp':
            case 'split':
                this.split('h');
                return;
            default:
                this.message = `Not an editor command in this simulator: ${input}`;
        }
    }

    private save(): void {
        this.buffer.saved = this.text;
        this.message = `"${this.buffer.name}" ${this.lines.length}L written`;
        this.log.add('saved');
    }

    private quit(): void {
        if (this.windows.length > 1) {
            this.windows.splice(this.activeWindow, 1);
            this.activeWindow = 0;
            return;
        }
        this.closed = true;
        this.log.add('quit');
    }

    // ---------------------------------------------------------------- jumps, tags and the quickfix list

    /** The next search match at or after the cursor, which is what gn works on. */
    private matchRange(): Range | null {
        if (!this.search) return null;
        const found = [...this.text.matchAll(toRegex(this.search))];
        const here = this.offset(this.cur);
        const hit = found.find(m => m.index + m[0].length > here) ?? found[0];
        if (!hit?.[0]) return null;
        this.log.add('gn');
        return { type: 'char', a: hit.index, b: hit.index + hit[0].length };
    }

    private tagObject(around: boolean): Range | null {
        const open: Array<{ name: string; start: number; end: number }> = [];
        const pairs: Array<{ start: number; inner: number; close: number; end: number }> = [];
        for (const match of this.text.matchAll(/<(\/?)([A-Za-z][\w-]*)[^<>]*?(\/?)>/g)) {
            const [whole, closing, name = '', selfClosing] = match;
            const end = match.index + whole.length;
            if (selfClosing) continue;
            if (!closing) {
                open.push({ name, start: match.index, end });
                continue;
            }
            const at = open.map(tag => tag.name).lastIndexOf(name);
            const tag = open[at];
            if (!tag) continue;
            open.length = at;
            pairs.push({ start: tag.start, inner: tag.end, close: match.index, end });
        }
        const here = this.offset(this.cur);
        // Inner pairs close first, so the first one around the cursor is the innermost
        const pair = pairs.find(p => p.start <= here && here < p.end) ?? pairs.find(p => p.start > here);
        if (!pair) return null;
        return around ? { type: 'char', a: pair.start, b: pair.end } : { type: 'char', a: pair.inner, b: pair.close };
    }

    /** Flash: type what you want to reach, then the label beside it, or Enter for the first. */
    private *jumpTo(): Step<Pos | null> {
        let pattern = '';
        let targets = new Map<string, Pos>();
        for (;;) {
            this.mode = 'command';
            this.commandLine = `⚡${pattern}`;
            this.pending = '';
            const key = yield* this.key();
            const labelled = targets.get(key);
            if (labelled || key === '<CR>' || key === '<Esc>') {
                this.flash.clear();
                this.mode = 'normal';
                this.commandLine = '';
                const to = key === '<Esc>' ? null : (labelled ?? [...targets.values()][0] ?? null);
                if (to) this.log.add('flash');
                return to;
            }
            if (key === '<BS>') pattern = pattern.slice(0, -1);
            else if (key.length === 1) pattern += key;

            const found: Pos[] = [];
            // A label must not be a letter that could be the next one typed
            const taken = new Set<string>();
            const needle = pattern.toLowerCase();
            for (let row = this.top; needle && row < Math.min(this.lines.length, this.top + VIEW_HEIGHT); row++) {
                const line = this.line(row).toLowerCase();
                for (let col = line.indexOf(needle); col >= 0; col = line.indexOf(needle, col + 1)) {
                    found.push({ row, col });
                    taken.add(line.charAt(col + needle.length));
                }
            }
            const labels = Array.from('asdfghjklqwertyuiopzxcvbnm').filter(label => !taken.has(label));
            targets = new Map();
            this.flash.clear();
            found.forEach((pos, i) => {
                const label = labels[i];
                if (!label) return;
                targets.set(label, pos);
                this.flash.set(`${pos.row}:${pos.col + needle.length}`, label);
            });
        }
    }

    private vimgrep(pattern: string): void {
        const regex = toRegex(pattern);
        this.quickfix = this.buffers.flatMap(buffer =>
            buffer.lines.flatMap((line, row) => {
                const col = line.search(regex);
                return col < 0 ? [] : [{ name: buffer.name, row, col }];
            })
        );
        this.quickfixIndex = -1;
        this.log.add('vimgrep');
        this.quickfixStep(1);
    }

    private quickfixStep(delta: number): void {
        const next = this.quickfixIndex + delta;
        const hit = this.quickfix[next];
        if (!hit) {
            this.message = this.quickfix.length ? 'No more items' : 'The quickfix list is empty';
            return;
        }
        if (this.quickfixIndex >= 0) this.log.add('quickfix-step');
        this.quickfixIndex = next;
        this.pushJump();
        this.open(hit.name);
        this.cur = this.clamp({ row: hit.row, col: hit.col });
        this.message = `(${next + 1} of ${this.quickfix.length})`;
    }

    // ---------------------------------------------------------------- mock LazyVim

    private open(name: string, lines?: string[]): void {
        let index = this.buffers.findIndex(b => b.name === name);
        if (index < 0) index = this.buffers.push(this.makeBuffer({ name, lines: lines ?? [''] })) - 1;
        this.windows[this.activeWindow] = index;
        this.top = 0;
    }

    private cycleBuffer(delta: number): void {
        const current = this.windows[this.activeWindow] ?? 0;
        this.windows[this.activeWindow] = (current + delta + this.buffers.length) % this.buffers.length;
        this.top = 0;
        this.log.add('buffer-cycle');
    }

    private closeBuffer(): void {
        if (this.buffers.length === 1) {
            this.message = 'This is the last buffer';
            return;
        }
        const index = this.windows[this.activeWindow] ?? 0;
        this.buffers.splice(index, 1);
        this.windows = this.windows.map(w => Math.max(0, w > index || w === this.buffers.length ? w - 1 : w));
        this.jumps = [];
        this.jumpIndex = 0;
        this.log.add('buffer-close');
    }

    private split(direction: 'v' | 'h'): void {
        this.splitDirection = direction;
        this.windows.splice(this.activeWindow + 1, 0, this.windows[this.activeWindow] ?? 0);
        this.activeWindow++;
        this.log.add(`split-${direction}`);
    }

    private focusWindow(delta: number): void {
        const next = this.activeWindow + delta;
        if (next < 0 || next >= this.windows.length) return;
        this.activeWindow = next;
        this.log.add('window-move');
    }

    private definitionRow(word: string): number {
        const declaration = new RegExp(
            `\\b(function|const|let|var|class|def|type|interface)\\s+${escapeRegex(word)}\\b`
        );
        return this.lines.findIndex(line => declaration.test(line));
    }

    private definition(): void {
        const word = this.wordUnderCursor();
        const row = word ? this.definitionRow(word.text) : -1;
        if (!word || row < 0) {
            this.message = 'No definition found';
            return;
        }
        this.pushJump();
        this.cur = { row, col: this.line(row).indexOf(word.text) };
        this.log.add('definition');
    }

    private references(): void {
        const word = this.wordUnderCursor();
        if (!word) return;
        const regex = new RegExp(`\\b${escapeRegex(word.text)}\\b`);
        this.popup = {
            title: `References to ${word.text}`,
            lines: this.lines.flatMap((line, row) => (regex.test(line) ? [`${row + 1}: ${line.trim()}`] : []))
        };
        this.log.add('references');
    }

    private hover(): void {
        const word = this.wordUnderCursor();
        if (!word) return;
        const row = this.definitionRow(word.text);
        this.popup = { title: word.text, lines: [row < 0 ? 'No documentation' : this.line(row).trim()] };
        this.log.add('hover');
    }

    private diagnostic(delta: number): void {
        const rows = this.buffer.diagnostics;
        const row =
            delta > 0
                ? (rows.find(r => r > this.cur.row) ?? rows[0])
                : ([...rows].reverse().find(r => r < this.cur.row) ?? rows.at(-1));
        if (row === undefined) {
            this.message = 'No diagnostics';
            return;
        }
        this.pushJump();
        this.cur = { row, col: firstNonBlank(this.line(row)) };
        this.message = 'Error: unexpected value (mock diagnostic)';
        this.log.add('diagnostic');
    }

    /** A filtered list: type to narrow it, arrows to pick, Enter to take one. */
    private *pick(title: string, items: (query: string) => string[]): Step<string | null> {
        let selected = 0;
        let shown: string[] = [];
        const query = yield* this.readLine('> ', (text, key) => {
            if (key === '<Down>' || key === '<C-j>' || key === '<C-n>') selected++;
            else if (key === '<Up>' || key === '<C-k>' || key === '<C-p>') selected--;
            shown = items(text).slice(0, 8);
            selected = Math.max(0, Math.min(selected, shown.length - 1));
            this.popup = { title, lines: shown, selected };
        });
        this.popup = null;
        this.commandLine = '';
        this.mode = 'normal';
        return query === null ? null : (shown[selected] ?? null);
    }

    private *leader(): Step<void> {
        this.popup = { title: 'Which Key', lines: WHICH_KEY };
        this.log.add('which-key');
        const key = yield* this.key();
        const group = ['f', 's', 'b', 'c', 'g', 'x', 'q'].includes(key) ? key + (yield* this.key()) : key;
        this.popup = null;
        switch (group) {
            case 'ff': {
                this.log.add('find-files');
                const names = [...this.buffers.map(b => b.name), 'package.json', 'README.md', 'server.js'];
                const choice = yield* this.pick('Find Files', query =>
                    [...new Set(names)].filter(name => name.toLowerCase().includes(query.toLowerCase()))
                );
                if (choice) {
                    this.open(choice);
                    this.log.add('picked-file');
                }
                return;
            }
            case 'sg': {
                this.log.add('grep');
                const choice = yield* this.pick('Live Grep', query =>
                    query
                        ? this.buffers.flatMap(b =>
                              b.lines.flatMap((line, row) =>
                                  line.toLowerCase().includes(query.toLowerCase())
                                      ? [`${b.name}:${row + 1}: ${line.trim()}`]
                                      : []
                              )
                          )
                        : []
                );
                const hit = /^(.*?):(\d+):/.exec(choice ?? '');
                if (hit) {
                    this.pushJump();
                    this.open(hit[1] ?? '');
                    this.cur = this.clamp({ row: Number(hit[2]) - 1, col: 0 });
                    this.log.add('grep-hit');
                }
                return;
            }
            case 'e':
                this.explorer = !this.explorer;
                this.log.add('explorer');
                return;
            case 'bd':
                this.closeBuffer();
                return;
            case '|':
                this.split('v');
                return;
            case '-':
                this.split('h');
                return;
            case 'ca': {
                const choice = yield* this.pick('Code Actions', () => ['Fix this problem', 'Add missing import']);
                if (!choice) return;
                this.buffer.diagnostics = this.buffer.diagnostics.filter(row => row !== this.cur.row);
                this.message = `Applied: ${choice} (mock)`;
                this.log.add('code-action');
                return;
            }
            case 'cr': {
                const word = this.wordUnderCursor();
                if (!word) return;
                const name = yield* this.readLine(`Rename ${word.text} to: `);
                this.mode = 'normal';
                if (!name) return;
                const regex = new RegExp(`\\b${escapeRegex(word.text)}\\b`, 'g');
                this.buffer.lines = this.lines.map(line => line.replace(regex, () => name));
                this.log.add('rename');
                return;
            }
            case 'cf': {
                const at = { ...this.cur };
                this.reindent(0, this.lines.length - 1);
                this.cur = at;
                this.log.add('format');
                return;
            }
            case 'gg':
                this.popup = {
                    title: 'LazyGit (mock)',
                    lines: ['On branch main', ` M ${this.buffer.name}`, '', 'space stage · c commit · Esc close']
                };
                this.log.add('lazygit');
                return;
            case 'xx':
                this.popup = {
                    title: 'Diagnostics',
                    lines: this.buffer.diagnostics.map(row => `${row + 1}: ${this.line(row).trim()}`)
                };
                this.log.add('diagnostics-list');
                return;
            case 'qq':
                this.command('qa');
                return;
            default:
                if (group !== '<Esc>') this.message = `<Space>${group} is not supported in this simulator`;
        }
    }
}
